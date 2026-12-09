import { supabase, isSupabaseConfigured } from './supabase';
import { resolveMerchantSlug, type Merchant } from './merchants';

export type CategoryBanner = {
  id: string;
  imageUrl: string;
  businessId: string;
  businessName: string;
  businessSlug: string | null;
};

function lookupSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function bannerProfileKey(banner: CategoryBanner): string {
  return (
    resolveMerchantSlug({
      id: banner.businessId,
      slug: banner.businessSlug,
      name: banner.businessName,
    } as Merchant) || banner.businessId
  );
}

export async function fetchCategoryBanners(categoryQuery: string): Promise<CategoryBanner[]> {
  const raw = categoryQuery.trim();
  if (!raw || raw.toLowerCase() === 'all' || !isSupabaseConfigured || !supabase) return [];

  const asSlug = lookupSlug(raw);
  const bySlug = await supabase.from('categories').select('id').eq('slug', asSlug).maybeSingle();
  const categoryId =
    bySlug.data?.id ||
    (await supabase.from('categories').select('id').eq('name', raw).maybeSingle()).data?.id;
  if (!categoryId) return [];

  const bannerQuery = await supabase
    .from('category_sponsored_banners')
    .select('id, image_url, business_id, sort_order')
    .eq('category_id', categoryId)
    .eq('active', true)
    .order('sort_order', { ascending: true })
    .limit(3);
  if (bannerQuery.error || !bannerQuery.data?.length) return [];

  const rows = bannerQuery.data.filter(
    (row) => row.image_url && row.image_url !== 'Not Set' && row.business_id,
  );
  const businessIds = [...new Set(rows.map((row) => String(row.business_id)))];
  if (!businessIds.length) return [];
  const businesses = await supabase
    .from('Business')
    .select('id, slug, displayName, businessName, status')
    .in('id', businessIds)
    .eq('status', 'Active');
  const byId = new Map(
    (businesses.data ?? []).map((business) => [String(business.id), business]),
  );

  return rows.flatMap((row) => {
    const business = byId.get(String(row.business_id));
    if (!business) return [];
    return [
      {
        id: String(row.id),
        imageUrl: String(row.image_url),
        businessId: String(business.id),
        businessName: String(business.displayName || business.businessName || 'Business'),
        businessSlug: (business.slug as string | null) ?? null,
      },
    ];
  });
}
