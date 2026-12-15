import 'server-only';

import { createServiceClient } from '@/lib/supabase/service';
import { normalizeBusinessName } from '@/lib/kyb/ids';

/** Well-known brand / marketplace names that must not auto-tick. */
const FAMOUS_BRAND_TOKENS = [
  'amazon',
  'flipkart',
  'myntra',
  'reliance',
  'jio',
  'airtel',
  'vodafone',
  'idea',
  'google',
  'microsoft',
  'apple',
  'samsung',
  'nokia',
  'xiaomi',
  'oneplus',
  'swiggy',
  'zomato',
  'blinkit',
  'zepto',
  'uber',
  'ola',
  'paytm',
  'phonepe',
  'gpay',
  'googlepay',
  'whatsapp',
  'facebook',
  'meta',
  'instagram',
  'netflix',
  'hotstar',
  'disney',
  'tata',
  'mahindra',
  'birla',
  'adani',
  'infosys',
  'tcs',
  'wipro',
  'hcl',
  'ibm',
  'oracle',
  'hdfc',
  'icici',
  'sbi',
  'axis',
  'kotak',
  'nykaa',
  'meesho',
  'snapdeal',
  'indiamart',
  'justdial',
  'sulekha',
  'lenskart',
  'croma',
  'vijaysales',
  'bigbasket',
  'dmart',
  'bigbazaar',
  'pantaloons',
  'westside',
  'lifestyle',
  'maxfashion',
  'starbucks',
  'mcdonald',
  'mcdonalds',
  'kfc',
  'dominos',
  'pizza hut',
  'pizzahut',
  'burger king',
  'burgerking',
  'finderb',
] as const;

export type KycHoldReason =
  | 'brand_name'
  | 'duplicate_id'
  | 'gst_city_mismatch'
  | 'duplicate_check_unavailable';

export function detectFamousBrandName(...names: Array<string | null | undefined>): string | null {
  for (const raw of names) {
    const normalized = normalizeBusinessName(raw || '');
    if (!normalized) continue;
    const tokens = new Set(normalized.split(' ').filter(Boolean));
    const compact = normalized.replace(/\s+/g, '');
    for (const brand of FAMOUS_BRAND_TOKENS) {
      const brandNorm = brand.replace(/\s+/g, '');
      const brandTokens = brand.split(/\s+/).filter(Boolean);
      // Exact / whole-token match only — avoid "max" matching random words via prefix.
      if (normalized === brand || compact === brandNorm) return brand;
      if (brandTokens.length === 1 && tokens.has(brandTokens[0])) return brand;
      if (
        brandTokens.length > 1 &&
        brandTokens.every((token) => tokens.has(token) || compact.includes(token.replace(/\s+/g, '')))
      ) {
        return brand;
      }
      if (normalized.startsWith(`${brand} `) || normalized.endsWith(` ${brand}`)) return brand;
      if (normalized.includes(` ${brand} `)) return brand;
    }
  }
  return null;
}

function normalizePlace(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when listing city looks like it belongs to the GST principal place. */
export function gstCityMatchesListing(input: {
  listingCity?: string | null;
  listingState?: string | null;
  gstCity?: string | null;
  gstDistrict?: string | null;
  gstState?: string | null;
  gstAddress?: string | null;
}): boolean {
  const listingCity = normalizePlace(input.listingCity || '');
  // Nothing to compare against — don't block on missing listing city alone.
  if (!listingCity) return true;

  const haystack = normalizePlace(
    [input.gstCity, input.gstDistrict, input.gstState, input.gstAddress].filter(Boolean).join(' '),
  );
  // GST returned no place data — can't prove mismatch.
  if (!haystack) return true;

  if (haystack.includes(listingCity)) return true;

  const listingTokens = listingCity.split(' ').filter((t) => t.length > 2);
  const hits = listingTokens.filter((token) => haystack.includes(token)).length;
  if (listingTokens.length && hits / listingTokens.length >= 0.8) return true;

  return false;
}

export type DuplicateIdCheck =
  | { status: 'ok'; hit: { field: string; otherBusinessId: string } | null }
  | { status: 'unavailable' };

export async function findDuplicateVerifiedId(input: {
  businessId: string;
  panHash?: string | null;
  panMasked?: string | null;
  gstin?: string | null;
  cinNumber?: string | null;
  udyamNumber?: string | null;
}): Promise<DuplicateIdCheck> {
  const supabase = createServiceClient();
  if (!supabase) return { status: 'unavailable' };

  const checks: Array<{ field: string; column: string; value: string }> = [];
  if (input.panHash) checks.push({ field: 'PAN', column: 'panHash', value: input.panHash });
  else if (input.panMasked) {
    checks.push({ field: 'PAN', column: 'panMasked', value: input.panMasked });
  }
  if (input.gstin) checks.push({ field: 'GSTIN', column: 'gstin', value: input.gstin.toUpperCase() });
  if (input.cinNumber) {
    checks.push({ field: 'CIN', column: 'cinNumber', value: input.cinNumber.toUpperCase() });
  }
  if (input.udyamNumber) {
    checks.push({
      field: 'Udyam',
      column: 'udyamNumber',
      value: input.udyamNumber.toUpperCase(),
    });
  }

  for (const check of checks) {
    const { data, error } = await supabase
      .from('Business')
      .select('id')
      .eq(check.column, check.value)
      .in('kycStatus', ['verified', 'approved'])
      .neq('id', input.businessId)
      .limit(1);
    if (error) return { status: 'unavailable' };
    if (data?.[0]?.id) {
      return { status: 'ok', hit: { field: check.field, otherBusinessId: data[0].id } };
    }
  }
  return { status: 'ok', hit: null };
}

export function holdMessage(reason: KycHoldReason, detail?: string): string {
  if (reason === 'brand_name') {
    return detail
      ? `“${detail}” looks like a protected brand name. FinderB held auto-verification for review.`
      : 'This listing name looks like a protected brand. FinderB held auto-verification for review.';
  }
  if (reason === 'duplicate_id') {
    return detail
      ? `This ${detail} is already used on another verified FinderB business. Auto-verification was held.`
      : 'This ID is already used on another verified FinderB business. Auto-verification was held.';
  }
  if (reason === 'duplicate_check_unavailable') {
    return 'Could not confirm this ID is unique right now. FinderB held auto-verification for review.';
  }
  return 'The GSTIN registered address does not match this listing city. Auto-verification was held for review.';
}
