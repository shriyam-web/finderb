import { inflateSync } from 'node:zlib';

const MAX_CV_BYTES = 5_000_000;

const ALLOWED = new Set(['pdf', 'doc', 'docx']);

export type CvKind = 'pdf' | 'doc' | 'docx';

export type InspectedCv = {
  kind: CvKind;
  bytes: Buffer;
  safeName: string;
  contentType: string;
};

function extensionOf(filename: string): string {
  const base = filename.split(/[/\\]/).pop() || '';
  const parts = base.toLowerCase().split('.');
  if (parts.length < 2) return '';
  return parts[parts.length - 1] || '';
}

function safeDownloadName(filename: string, kind: CvKind): string {
  const base = (filename.split(/[/\\]/).pop() || 'cv')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9._ -]/g, '')
    .trim()
    .slice(0, 80);
  return `${base || 'cv'}.${kind}`;
}

function hasDangerousAscii(bytes: Buffer): boolean {
  const head = bytes.subarray(0, 8);
  if (head[0] === 0x4d && head[1] === 0x5a) return true;
  if (head[0] === 0x7f && head[1] === 0x45 && head[2] === 0x4c && head[3] === 0x46) return true;
  const sample = bytes.subarray(0, Math.min(bytes.length, 64)).toString('utf8');
  return sample.startsWith('#!') || sample.startsWith('<?php') || sample.startsWith('<script');
}

function zipNames(bytes: Buffer): string[] {
  const names: string[] = [];
  let offset = 0;
  while (offset + 30 < bytes.length) {
    if (bytes[offset] !== 0x50 || bytes[offset + 1] !== 0x4b || bytes[offset + 2] !== 0x03 || bytes[offset + 3] !== 0x04) {
      offset += 1;
      continue;
    }
    const nameLen = bytes.readUInt16LE(offset + 26);
    const extraLen = bytes.readUInt16LE(offset + 28);
    const start = offset + 30;
    if (start + nameLen > bytes.length) break;
    names.push(bytes.subarray(start, start + nameLen).toString('utf8'));
    const compressed = bytes.readUInt32LE(offset + 18);
    offset = start + nameLen + extraLen + compressed;
  }
  return names;
}

function docxIsUnsafe(bytes: Buffer): boolean {
  const names = zipNames(bytes).map((name) => name.replace(/\\/g, '/').toLowerCase());
  if (!names.some((name) => name === 'word/document.xml' || name.endsWith('/word/document.xml'))) return true;
  return names.some((name) => {
    if (name.includes('..')) return true;
    if (name.includes('vbaproject')) return true;
    return /\.(exe|apk|js|vbs|bat|cmd|scr|dll|msi|html|htm|svg|jar|ps1)$/i.test(name);
  });
}

function pdfHeaderAt(bytes: Buffer): number {
  const head = bytes.subarray(0, Math.min(bytes.length, 1024)).toString('latin1');
  return head.indexOf('%PDF-');
}

const PDF_NAME = String.raw`(?:#[0-9A-Fa-f]{2}|[^\s<>[\](){}/%])+`;
const PDF_DELIM = String.raw`[\s<>[\](){}/%]`;

function decodePdfName(body: string): string {
  return body.replace(/#([0-9A-Fa-f]{2})/g, (_m, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

function normalizePdfNames(structure: string): string {
  return structure.replace(new RegExp(String.raw`\/(${PDF_NAME})`, 'g'), (_full, body: string) => `/${decodePdfName(body)}`);
}

function isStreamKeyword(raw: string, index: number): boolean {
  if (raw.slice(index, index + 6) !== 'stream') return false;
  const prev = index > 0 ? raw[index - 1] : '';
  if (prev && !/[\s<>[\]]/.test(prev)) return false;
  const next = raw[index + 6];
  return next === undefined || /[\s\r\n]/.test(next);
}

function integerObjectLengths(raw: string): Map<string, number> {
  const map = new Map<string, number>();
  const re = /(\d+)\s+(\d+)\s+obj\s+(\d+)\s+endobj/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    map.set(`${Number(match[1])} ${Number(match[2])}`, Number(match[3]));
  }
  return map;
}

function streamByteLength(gap: string, lengths: Map<string, number>): number | null {
  const re = new RegExp(String.raw`\/Length(?=${PDF_DELIM})\s+(\d+)(?:\s+(\d+)\s+R)?`, 'g');
  const matches = [...gap.matchAll(re)];
  if (!matches.length) return null;
  const last = matches[matches.length - 1];
  if (last[2] !== undefined) return lengths.get(`${Number(last[1])} ${Number(last[2])}`) ?? null;
  const direct = Number(last[1]);
  return Number.isFinite(direct) ? direct : null;
}

function endstreamOffset(raw: string, dataStart: number, length: number): number | null {
  const direct = dataStart + length;
  if (raw.startsWith('endstream', direct)) return direct;
  let afterEol = direct;
  if (raw[afterEol] === '\r') afterEol += 1;
  if (raw[afterEol] === '\n') afterEol += 1;
  if (afterEol !== direct && raw.startsWith('endstream', afterEol)) return afterEol;
  return null;
}

function findEndstream(raw: string, dataStart: number): number {
  let from = dataStart;
  while (from < raw.length) {
    const end = raw.indexOf('endstream', from);
    if (end < 0) return -1;
    const after = raw.slice(end + 9, end + 48);
    if (/^\s*(?:endobj|%|startxref|xref|\d+\s+\d+\s+obj|$)/.test(after) || /^\s*$/.test(after)) return end;
    from = end + 9;
  }
  return -1;
}

function appendObjStm(dict: string, data: Buffer, parts: string[]) {
  const names = normalizePdfNames(dict);
  if (!new RegExp(String.raw`\/ObjStm(?=${PDF_DELIM})`).test(names)) return;
  if (!new RegExp(String.raw`\/FlateDecode(?=${PDF_DELIM})`).test(names)) return;
  try {
    parts.push(inflateSync(data, { maxOutputLength: 8_000_000 }).toString('latin1'));
  } catch {
    parts.push(' ');
  }
}

/**
 * Dictionary text only. Stream bytes (photos, fonts) are skipped so they cannot
 * look like /JS. Object streams are inflated because that is where a script can hide.
 */
function pdfStructure(bytes: Buffer): string {
  const raw = bytes.toString('latin1');
  const lengths = integerObjectLengths(raw);
  const inflated: string[] = [];
  let structure = '';
  let i = 0;
  while (i < raw.length) {
    const at = raw.indexOf('stream', i);
    if (at < 0) {
      structure += raw.slice(i);
      break;
    }
    if (!isStreamKeyword(raw, at)) {
      structure += raw.slice(i, at + 6);
      i = at + 6;
      continue;
    }
    const gap = raw.slice(i, at);
    const length = streamByteLength(gap, lengths);
    const dataStart = raw[at + 6] === '\r' && raw[at + 7] === '\n' ? at + 8 : /[\r\n]/.test(raw[at + 6] || '') ? at + 7 : at + 6;
    const knownEnd = length == null ? null : endstreamOffset(raw, dataStart, length);
    const end = knownEnd ?? findEndstream(raw, dataStart);
    structure += gap;
    if (end < 0) break;
    const dataEnd = knownEnd == null ? end : dataStart + (length as number);
    appendObjStm(gap, bytes.subarray(dataStart, Math.min(dataEnd, bytes.length)), inflated);
    const next = end + 'endstream'.length;
    if (next <= i) {
      i += 1;
      continue;
    }
    i = next;
  }
  return `${structure}\n${inflated.join('\n')}`;
}

/**
 * Block a script action, a launch action, or an embedded file.
 * /EmbeddedFiles, an empty JavaScript name tree, and link actions (/URI, /OpenAction)
 * are normal in a résumé and are allowed.
 */
function pdfIsUnsafe(bytes: Buffer): boolean {
  const text = normalizePdfNames(pdfStructure(bytes));
  const name = (token: string) => String.raw`\/${token}(?=${PDF_DELIM})`;
  const js = name('JS');
  const javascript = name('JavaScript');
  const hexString = String.raw`<[^<]`;
  if (new RegExp(`${name('S')}\\s*${javascript}`).test(text)) return true;
  if (new RegExp(`${name('S')}\\s*${js}`).test(text)) return true;
  if (new RegExp(`${js}\\s*(?:\\(|${hexString}|<<|\\d+\\s+\\d+\\s+R)`).test(text)) return true;
  if (new RegExp(`${javascript}\\s*(?:\\(|${hexString})`).test(text)) return true;
  if (new RegExp(`${name('Launch')}\\s*(?:<<|\\(|\\d+\\s+\\d+\\s+R)`).test(text)) return true;
  if (new RegExp(name('EmbeddedFile')).test(text)) return true;
  return false;
}

export function inspectCv(filename: string, bytes: Buffer): { ok: true; file: InspectedCv } | { ok: false; error: string } {
  if (!bytes.length) return { ok: false, error: 'The CV file is empty.' };
  if (bytes.length > MAX_CV_BYTES) return { ok: false, error: 'CV must be 5 MB or smaller.' };
  const ext = extensionOf(filename);
  if (!ALLOWED.has(ext)) {
    return { ok: false, error: 'Upload a PDF, DOC, or DOCX only.' };
  }
  if ((filename.match(/\./g) || []).length > 1 && !filename.toLowerCase().endsWith(`.${ext}`)) {
    return { ok: false, error: 'Upload a PDF, DOC, or DOCX only.' };
  }
  if (hasDangerousAscii(bytes)) {
    return { ok: false, error: 'This file is not an allowed document.' };
  }

  if (ext === 'pdf') {
    if (pdfHeaderAt(bytes) < 0) {
      return { ok: false, error: 'This PDF could not be read. Upload a real PDF.' };
    }
    if (pdfIsUnsafe(bytes)) {
      return { ok: false, error: 'This PDF includes scripts or embedded files. Upload a plain PDF.' };
    }
    return {
      ok: true,
      file: {
        kind: 'pdf',
        bytes,
        safeName: safeDownloadName(filename, 'pdf'),
        contentType: 'application/pdf',
      },
    };
  }

  if (ext === 'docx') {
    const zip = bytes[0] === 0x50 && bytes[1] === 0x4b;
    if (!zip || docxIsUnsafe(bytes)) {
      return { ok: false, error: 'This Word file could not be accepted. Upload a plain DOCX without macros.' };
    }
    return {
      ok: true,
      file: {
        kind: 'docx',
        bytes,
        safeName: safeDownloadName(filename, 'docx'),
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
    };
  }

  const ole = bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
  if (!ole) return { ok: false, error: 'This Word file could not be read. Upload a real DOC or a DOCX.' };
  const ascii = bytes.toString('latin1');
  if (/vbaProject|_VBA_PROJECT|Macros/i.test(ascii)) {
    return { ok: false, error: 'Word files with macros are not accepted.' };
  }
  return {
    ok: true,
    file: {
      kind: 'doc',
      bytes,
      safeName: safeDownloadName(filename, 'doc'),
      contentType: 'application/msword',
    },
  };
}
