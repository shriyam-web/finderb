export const BUSINESS_ENTITY_TYPES = [
  {
    id: 'proprietorship',
    label: 'Sole proprietorship / Individual',
    hint: 'Business runs in the owner’s personal name.',
  },
  {
    id: 'partnership',
    label: 'Partnership firm',
    hint: 'Registered partnership with partners.',
  },
  {
    id: 'llp',
    label: 'LLP',
    hint: 'Limited Liability Partnership.',
  },
  {
    id: 'company',
    label: 'Private / Public limited company',
    hint: 'Incorporated company with a company PAN.',
  },
  {
    id: 'other',
    label: 'Other',
    hint: 'Trust, society, HUF, or another structure.',
  },
] as const;

export type BusinessEntityTypeId = (typeof BUSINESS_ENTITY_TYPES)[number]['id'];

const IDS = new Set<string>(BUSINESS_ENTITY_TYPES.map((item) => item.id));

export function isBusinessEntityType(value: unknown): value is BusinessEntityTypeId {
  return typeof value === 'string' && IDS.has(value);
}

export function normalizeBusinessEntityType(value: unknown): BusinessEntityTypeId | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  return isBusinessEntityType(trimmed) ? trimmed : null;
}

export function businessEntityTypeLabel(value: string | null | undefined): string {
  const id = normalizeBusinessEntityType(value);
  if (!id) return value?.trim() || '—';
  return BUSINESS_ENTITY_TYPES.find((item) => item.id === id)?.label || id;
}

/** Prefer personal PAN for proprietorships; entity PAN / Udyam / GSTIN for others. */
export function entityPrefersOwnerPan(entityType: string | null | undefined): boolean {
  const id = normalizeBusinessEntityType(entityType);
  return id === 'proprietorship';}

/**
 * How FinderB grants the public business-verified tick.
 * - proprietor_id: DigiLocker owner + PAN/Udyam name match
 * - company_cin: DigiLocker owner + CIN with MCA director match
 * - manual_only: DigiLocker owner only; business tick needs admin (no safe auto API)
 */
export type BusinessVerifyPath = 'proprietor_id' | 'company_cin' | 'manual_only';

export function businessVerifyPath(entityType: string | null | undefined): BusinessVerifyPath {
  const id = normalizeBusinessEntityType(entityType);
  if (id === 'proprietorship') return 'proprietor_id';
  if (id === 'company') return 'company_cin';
  return 'manual_only';
}

export function businessVerifyPathHint(entityType: string | null | undefined): string {
  const path = businessVerifyPath(entityType);
  if (path === 'manual_only') {
    return 'Complete the steps below. Some business types need a FinderB review for the public tick.';
  }
  return 'Complete the steps below to verify this listing. Follow each screen as it appears.';
}

export const KYC_AUTHENTIC_NAME_HINT =
  'Enter authentic details only. Incorrect names can block business verification later.';
