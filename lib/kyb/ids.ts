import { createHash } from 'crypto';

const NAME_STOP_WORDS = new Set([
  'pvt',
  'private',
  'ltd',
  'limited',
  'llp',
  'and',
  'the',
  'of',
  'co',
  'company',
  'enterprise',
  'enterprises',
  'proprietorship',
  'prop',
]);

export function normalizePan(value: string): string | null {
  const pan = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan) ? pan : null;
}

export function maskPan(pan: string): string {
  return `XXXXX${pan.slice(5, 9)}X`;
}

/** One-way fingerprint for duplicate PAN checks — never store the raw PAN. */
export function hashPan(pan: string): string {
  const pepper =
    process.env.KYB_PAN_PEPPER?.trim() ||
    process.env.CASHFREE_SECURE_ID_CLIENT_SECRET?.trim() ||
    'finderb-kyb-pan';
  return createHash('sha256').update(`${pepper}:${pan.toUpperCase()}`).digest('hex');
}

export function normalizeUdyam(value: string): string | null {
  const compact = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const match = compact.match(/^UDYAM([A-Z]{2})(\d{2})(\d{7})$/);
  if (!match) return null;
  return `UDYAM-${match[1]}-${match[2]}-${match[3]}`;
}

export function normalizeGstin(value: string): string | null {
  const gstin = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin) ? gstin : null;
}

/** MCA Corporate Identification Number (21 chars). */
export function normalizeCin(value: string): string | null {
  const cin = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-Z]{1}[0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/.test(cin) ? cin : null;
}

/** Normalize DOB to YYYY-MM-DD for DigiLocker ↔ MCA director matching. */
export function normalizeDob(value: string | null | undefined): string | null {
  const raw = String(value || '').trim();
  if (!raw) return null;
  let match = raw.match(/^(\d{2})[-/.](\d{2})[-/.](\d{4})$/);
  if (match) {
    const [, dd, mm, yyyy] = match;
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  match = raw.match(/^(\d{4})[-/.](\d{2})[-/.](\d{2})$/);
  if (match) {
    const [, yyyy, mm, dd] = match;
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  return null;
}

export function cashfreePersonName(value: string): string {
  return value
    .replace(/[^A-Za-z0-9 .\-/&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 85);
}

export function normalizeBusinessName(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token && !NAME_STOP_WORDS.has(token))
    .join(' ');
}

/** True when two business or person names refer to the same party. */
export function businessNamesMatch(leftRaw: string, rightRaw: string): boolean {
  const left = normalizeBusinessName(leftRaw);
  const right = normalizeBusinessName(rightRaw);
  if (!left || !right) return false;
  if (left === right) return true;

  // Substring only when the shorter name is a substantial part of the longer one.
  const [shorter, longer] = left.length <= right.length ? [left, right] : [right, left];
  if (
    shorter.length >= 6 &&
    longer.includes(shorter) &&
    shorter.length / longer.length >= 0.7
  ) {
    return true;
  }

  const leftTokens = left.split(' ').filter((token) => token.length > 2);
  const rightTokens = right.split(' ').filter((token) => token.length > 2);
  if (!leftTokens.length || !rightTokens.length) return false;
  const rightSet = new Set(rightTokens);
  const hits = leftTokens.filter((token) => rightSet.has(token)).length;
  const maxLen = Math.max(leftTokens.length, rightTokens.length);
  const coverage = hits / maxLen;
  const minHits = maxLen >= 3 ? 2 : 1;
  return hits >= minHits && coverage >= 0.75;
}

/** Accept Cashfree PAN name-match results that are strong enough for auto-tick. */
export function panNameMatchAccepted(result: {
  name_match_result?: string | null;
  name_match_score?: string | number | null;
}): boolean {
  const label = String(result.name_match_result || '').toUpperCase();
  if (label === 'DIRECT_MATCH' || label === 'GOOD_PARTIAL_MATCH') return true;
  if (label === 'NO_MATCH' || label === 'POOR_PARTIAL_MATCH') return false;
  const score = Number(result.name_match_score);
  if (Number.isFinite(score)) return score >= 0.75;
  // Older responses without score — fall back to caller’s string name match only.
  return true;
}

export function anyNameMatches(registered: string, candidates: Array<string | null | undefined>): boolean {
  const name = registered.trim();
  if (!name) return false;
  return candidates.some((candidate) => Boolean(candidate && businessNamesMatch(name, candidate)));
}
