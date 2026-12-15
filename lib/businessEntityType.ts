export const BUSINESS_ENTITY_TYPES = [
  {
    id: 'proprietorship',
    label: 'Sole proprietorship',
    hint: 'One owner — business runs in your personal name. Next step: PAN or Udyam.',
  },
  {
    id: 'partnership',
    label: 'Partnership',
    hint: 'Two or more partners (not a sole proprietorship). Public tick needs FinderB review.',
  },
  {
    id: 'llp',
    label: 'LLP',
    hint: 'Limited Liability Partnership. Public tick needs FinderB review.',
  },
  {
    id: 'company',
    label: 'Private / Public limited company',
    hint: 'Incorporated company. Next step: CIN.',
  },
  {
    id: 'other',
    label: 'Other',
    hint: 'Trust, society, HUF, or another structure. Public tick needs FinderB review.',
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
    return 'Choose an option below. This business type may need a FinderB review for the public tick.';
  }
  return 'Choose an option below to continue.';
}

export const KYC_AUTHENTIC_NAME_HINT =
  'Enter authentic details only. Incorrect names can block business verification later.';
