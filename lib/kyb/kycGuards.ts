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
  | 'gst_city_mismatch';

export function detectFamousBrandName(...names: Array<string | null | undefined>): string | null {
  for (const raw of names) {
    const normalized = normalizeBusinessName(raw || '');
    if (!normalized) continue;
    const compact = normalized.replace(/\s+/g, '');
    for (const brand of FAMOUS_BRAND_TOKENS) {
      const brandNorm = brand.replace(/\s+/g, '');
      if (
        normalized === brand ||
        normalized.startsWith(`${brand} `) ||
        normalized.endsWith(` ${brand}`) ||
        normalized.includes(` ${brand} `) ||
        compact === brandNorm ||
        compact.startsWith(brandNorm)
      ) {
        return brand;
      }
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
  if (!listingCity) return true; // no listing city to compare — don't block

  const haystack = normalizePlace(
    [input.gstCity, input.gstDistrict, input.gstState, input.gstAddress].filter(Boolean).join(' '),
  );
  if (!haystack) return true; // GST didn't return place data

  if (haystack.includes(listingCity) || listingCity.includes(haystack.split(' ')[0] || '')) {
    return true;
  }

  const listingTokens = listingCity.split(' ').filter((t) => t.length > 2);
  const hits = listingTokens.filter((token) => haystack.includes(token)).length;
  if (listingTokens.length && hits / listingTokens.length >= 0.6) return true;

  const listingState = normalizePlace(input.listingState || '');
  if (listingState && input.gstState) {
    const gstState = normalizePlace(input.gstState);
    // State alone is not enough if city clearly differs — already failed above.
    void gstState;
  }
  return false;
}

export async function findDuplicateVerifiedId(input: {
  businessId: string;
  panMasked?: string | null;
  gstin?: string | null;
  cinNumber?: string | null;
  udyamNumber?: string | null;
}): Promise<{ field: string; otherBusinessId: string } | null> {
  const supabase = createServiceClient();
  if (!supabase) return null;

  const checks: Array<{ field: string; column: string; value: string }> = [];
  if (input.panMasked) checks.push({ field: 'PAN', column: 'panMasked', value: input.panMasked });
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
    const { data } = await supabase
      .from('Business')
      .select('id')
      .eq(check.column, check.value)
      .in('kycStatus', ['verified', 'approved'])
      .neq('id', input.businessId)
      .limit(1);
    if (data?.[0]?.id) {
      return { field: check.field, otherBusinessId: data[0].id };
    }
  }
  return null;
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
  return 'The GSTIN registered address does not match this listing city. Auto-verification was held for review.';
}
