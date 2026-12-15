export const BUSINESS_ENTITY_TYPES = [
  {
    id: 'proprietorship',
    label: 'Sole proprietorship',
    hint: 'One owner — business runs in your personal name. Next step: PAN or Udyam.',
  },
  {
    id: 'partnership',
    label: 'Partnership',
    hint: 'Two or more partners. Next step: firm PAN or GSTIN (firm).',
  },
  {
    id: 'llp',
    label: 'LLP',
    hint: 'Limited Liability Partnership. Next step: LLP PAN or GSTIN.',
  },
  {
    id: 'company',
    label: 'Private / Public limited company',
    hint: 'Incorporated company. Next step: CIN.',
  },
  {
    id: 'other',
    label: 'Other',
    hint: 'Trust, society, HUF, or similar. Next step: entity PAN or GSTIN.',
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
  return id === 'proprietorship';
}

/**
 * How FinderB grants the public business-verified tick.
 * - proprietor_id: DigiLocker + individual PAN/Udyam
 * - company_cin: DigiLocker + CIN director name+DOB
 * - entity_id: DigiLocker + firm/LLP/other PAN or GSTIN (PAN type must match entity)
 * - manual_only: reserved (unused for current types)
 */
export type BusinessVerifyPath = 'proprietor_id' | 'company_cin' | 'entity_id' | 'manual_only';

export function businessVerifyPath(entityType: string | null | undefined): BusinessVerifyPath {
  const id = normalizeBusinessEntityType(entityType);
  if (id === 'proprietorship') return 'proprietor_id';
  if (id === 'company') return 'company_cin';
  if (id === 'partnership' || id === 'llp' || id === 'other') return 'entity_id';
  return 'manual_only';
}

export function businessVerifyPathHint(entityType: string | null | undefined): string {
  const path = businessVerifyPath(entityType);
  if (path === 'entity_id') {
    return 'Verify with the entity PAN or an active GSTIN that matches this listing.';
  }
  if (path === 'manual_only') {
    return 'Choose an option below. This business type may need a FinderB review for the public tick.';
  }
  return 'Choose an option below to continue.';
}

export const KYC_AUTHENTIC_NAME_HINT =
  'Enter authentic details only. Incorrect names can block business verification later.';
