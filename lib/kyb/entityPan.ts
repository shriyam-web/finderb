import type { BusinessEntityTypeId } from '@/lib/businessEntityType';
import { normalizeBusinessEntityType } from '@/lib/businessEntityType';
import { normalizePan } from '@/lib/kyb/ids';

/** 4th character of PAN = holder category (Income Tax). */
export function panHolderCode(pan: string): string | null {
  const normalized = normalizePan(pan);
  return normalized ? normalized[3] : null;
}

/** PAN embedded in GSTIN (characters 3–12). */
export function panFromGstin(gstin: string): string | null {
  const raw = gstin.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.length !== 15) return null;
  return normalizePan(raw.slice(2, 12));
}

export function panCodeLabel(code: string | null | undefined): string {
  switch ((code || '').toUpperCase()) {
    case 'P':
      return 'individual';
    case 'F':
      return 'firm';
    case 'C':
      return 'company';
    case 'H':
      return 'HUF';
    case 'T':
      return 'trust';
    case 'A':
      return 'AOP';
    case 'B':
      return 'BOI';
    case 'J':
      return 'artificial juridical person';
    case 'L':
      return 'local authority';
    case 'G':
      return 'government';
    default:
      return 'unknown';
  }
}

/**
 * Allowed PAN holder codes for entity-auto-verify paths.
 * LLP often receives firm (F) PAN in practice; C accepted when Cashfree type says LLP.
 */
export function allowedPanCodesForEntity(entityType: string | null | undefined): string[] {
  const id = normalizeBusinessEntityType(entityType);
  if (id === 'partnership') return ['F'];
  if (id === 'llp') return ['F', 'C'];
  if (id === 'other') return ['H', 'T', 'A', 'B', 'J'];
  if (id === 'company') return ['C'];
  if (id === 'proprietorship') return ['P'];
  return [];
}

export function panCodeAllowedForEntity(
  entityType: string | null | undefined,
  panOrCode: string,
): boolean {
  const code = panOrCode.length === 1 ? panOrCode.toUpperCase() : panHolderCode(panOrCode);
  if (!code) return false;
  return allowedPanCodesForEntity(entityType).includes(code);
}

/** Cashfree PAN `type` strings that fit non-individual entity paths. */
export function cashfreePanTypeFitsEntity(
  entityType: string | null | undefined,
  panType: string | null | undefined,
): boolean {
  const id = normalizeBusinessEntityType(entityType) as BusinessEntityTypeId | null;
  const type = (panType || '').toLowerCase();
  if (!id || !type) return true; // fall back to PAN 4th-char check only
  if (id === 'partnership') return /firm|partnership|f\b/.test(type) && !/individual|person|proprietor/.test(type);
  if (id === 'llp') return /llp|firm|company|limited/.test(type) && !/individual|person|proprietor/.test(type);
  if (id === 'other') {
    return /huf|trust|society|aop|boi|artificial|juridical|association/.test(type);
  }
  return true;
}

export function entityPanMismatchMessage(entityType: string | null | undefined): string {
  const id = normalizeBusinessEntityType(entityType);
  if (id === 'partnership') {
    return 'Use the partnership firm PAN (4th letter F), not an individual PAN.';
  }
  if (id === 'llp') {
    return 'Use the LLP’s entity PAN (not an individual PAN).';
  }
  if (id === 'other') {
    return 'Use the entity PAN for this trust / HUF / society (not an individual PAN).';
  }
  return 'This PAN type does not match the selected business type.';
}
