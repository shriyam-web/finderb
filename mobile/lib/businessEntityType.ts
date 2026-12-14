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

export function normalizeBusinessEntityType(value: unknown): BusinessEntityTypeId | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  return IDS.has(trimmed) ? (trimmed as BusinessEntityTypeId) : null;
}

export const KYC_AUTHENTIC_NAME_HINT =
  'Enter authentic details only. During business verification (KYC), this information can be checked against PAN, Udyam, or GSTIN.';
