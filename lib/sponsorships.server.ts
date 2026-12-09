import {
  applyFixedSlotOrder,
  getCategoryFixedSlotIds,
  placementIsLive,
  slotIdsFromPlacements,
  stampSponsored,
  type CategoryFixedSlotRow,
  type SponsoredPlacementRow,
} from '@/lib/categoryFixedSlots';
import { filterBusinessesWithPublicPhotos, mapBusinessRecord } from '@/lib/businessMapping';

export type SponsorshipSurface = 'home' | 'results';

export type SponsoredBannerView = {
  id: string;
  imageUrl: string;
  businessId: string;
  businessName: string;
  businessSlug: string | null;
};

type DbError = { code?: string; message?: string } | null;

type SupabaseLike = {
  from: (table: string) => any;
};

const CATEGORY_LOOKUP_SELECT =
  'id, name, slug, fixed_slots, position_1_business_id, position_2_business_id, position_3_business_id';

export function missingSponsorshipTable(error: DbError): boolean {
  if (!error) return false;
  const msg = `${error.code || ''} ${error.message || ''}`.toLowerCase();
  return (
    msg.includes('42p01') ||
    msg.includes('pgrst205') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache') ||
    msg.includes('could not find')
  );
}

function lookupSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function findCategorySlotRow(
  supabase: SupabaseLike,
  categoryName: string
): Promise<(CategoryFixedSlotRow & { id: string; name?: string; slug?: string | null }) | null> {
  const raw = categoryName.trim();
  if (!raw || raw.toLowerCase() === 'all') return null;
  const asSlug = lookupSlug(raw);
  const bySlug = await supabase
    .from('categories')
    .select(CATEGORY_LOOKUP_SELECT)
    .eq('slug', asSlug)
    .maybeSingle();
  if (bySlug.data?.id) return bySlug.data;
  const byName = await supabase
    .from('categories')
    .select(CATEGORY_LOOKUP_SELECT)
    .eq('name', raw)
    .maybeSingle();
  return byName.data?.id ? byName.data : null;
}

export async function resolveSponsoredSlots(
  supabase: SupabaseLike,
  categoryName: string,
  surface: SponsorshipSurface
): Promise<{ slotIds: Array<string | null>; categoryId: string | null }> {
  const row = await findCategorySlotRow(supabase, categoryName);
  if (!row?.id) return { slotIds: [], categoryId: null };

  const placementQuery = await supabase
    .from('category_sponsored_placements')
    .select('position, business_id, active, allow_duplicate, starts_at, expires_at, surface')
    .eq('category_id', row.id)
    .eq('surface', surface);

  if (placementQuery.error) {
    if (!missingSponsorshipTable(placementQuery.error)) {
      console.error('Sponsored placement lookup failed:', placementQuery.error.message);
    }
    return { slotIds: getCategoryFixedSlotIds(row), categoryId: row.id };
  }

  const live = ((placementQuery.data ?? []) as SponsoredPlacementRow[]).filter((placement) =>
    placementIsLive(placement)
  );
  return { slotIds: slotIdsFromPlacements(live), categoryId: row.id };
}

export async function mergePinnedBusinesses<T extends { id: string }>(
  supabase: SupabaseLike,
  businesses: T[],
  slotIds: Array<string | null>
): Promise<T[]> {
  const have = new Set(businesses.map((business) => business.id));
  const missing = [...new Set(slotIds.filter((id): id is string => Boolean(id && !have.has(id))))];
  if (!missing.length) return businesses;
  const extra = await supabase
    .from('Business')
    .select('*')
    .in('id', missing)
    .eq('status', 'Active');
  if (extra.error || !extra.data?.length) return businesses;
  const mapped = filterBusinessesWithPublicPhotos(
    (extra.data as Record<string, unknown>[]).map((row) => mapBusinessRecord(row)).filter((row) => row.id)
  ) as unknown as T[];
  return [...businesses, ...mapped];
}

export function orderWithSponsoredSlots<T extends { id: string }>(
  items: T[],
  slotIds: Array<string | null>,
  arrangeRest?: (rows: T[]) => T[]
): Array<T & { sponsored: boolean; sponsoredPosition: number | null }> {
  const pinned = new Set(slotIds.filter((id): id is string => Boolean(id)));
  const arranged = arrangeRest
    ? [...arrangeRest(items.filter((item) => !pinned.has(item.id))), ...items.filter((item) => pinned.has(item.id))]
    : items;
  return stampSponsored(applyFixedSlotOrder(arranged, slotIds), slotIds) as Array<
    T & { sponsored: boolean; sponsoredPosition: number | null }
  >;
}

function categoryMatchesQuery(name: string, slug: string | null | undefined, query: string): boolean {
  const q = query.trim().toLowerCase();
  const label = name.trim().toLowerCase();
  const slugLabel = (slug || '').trim().toLowerCase();
  if (q.length < 2 || label.length < 3) return false;
  return label === q || slugLabel === q || label.includes(q) || (label.length >= 4 && q.includes(label));
}

export async function decorateSearchSponsorship<T extends { id: string; sponsored?: boolean; sponsoredPosition?: number | null }>(
  supabase: SupabaseLike,
  items: T[],
  query: string
): Promise<T[]> {
  if (!items.length) return items;
  const ids = [...new Set(items.map((item) => item.id).filter(Boolean))];
  const placementQuery = await supabase
    .from('category_sponsored_placements')
    .select('category_id, surface, position, business_id, active, allow_duplicate, starts_at, expires_at')
    .eq('active', true)
    .eq('surface', 'results')
    .in('business_id', ids);
  if (placementQuery.error || !placementQuery.data?.length) {
    return items.map((item) => ({ ...item, sponsored: false, sponsoredPosition: null }));
  }
  const live = (placementQuery.data as Array<SponsoredPlacementRow & { category_id?: string; surface?: string }>).filter(
    (row) => placementIsLive(row)
  );
  const sponsoredIds = new Set(live.map((row) => String(row.business_id)));
  let tagged = items.map((item) => ({
    ...item,
    sponsored: sponsoredIds.has(item.id),
    sponsoredPosition: null as number | null,
  }));
  const categoryIds = [...new Set(live.map((row) => String(row.category_id || '')).filter(Boolean))];
  if (!categoryIds.length) return tagged;
  const categoryQuery = await supabase.from('categories').select('id, name, slug').in('id', categoryIds);
  const matched = ((categoryQuery.data ?? []) as Array<{ id: string; name?: string; slug?: string | null }>).filter(
    (category) => categoryMatchesQuery(category.name || '', category.slug, query)
  );
  if (matched.length !== 1) return tagged;
  const categoryId = matched[0].id;
  const slots = slotIdsFromPlacements(
    live.filter((row) => String(row.category_id || '') === categoryId && row.surface === 'results')
  );
  tagged = stampSponsored(tagged, slots).map((item) => ({
    ...item,
    sponsored: Boolean(item.sponsored) || sponsoredIds.has(item.id),
  }));
  return applyFixedSlotOrder(tagged, slots);
}

export async function loadCategoryBanners(
  supabase: SupabaseLike,
  categoryName: string
): Promise<SponsoredBannerView[]> {
  const row = await findCategorySlotRow(supabase, categoryName);
  if (!row?.id) return [];
  const bannerQuery = await supabase
    .from('category_sponsored_banners')
    .select('id, image_url, business_id, sort_order, active')
    .eq('category_id', row.id)
    .eq('active', true)
    .order('sort_order', { ascending: true });
  if (bannerQuery.error || !bannerQuery.data?.length) return [];
  const banners = (bannerQuery.data as Array<{
    id: string;
    image_url?: string | null;
    business_id?: string | null;
    sort_order?: number | null;
  }>)
    .filter((banner) => banner.image_url && banner.image_url !== 'Not Set' && banner.business_id)
    .slice(0, 3);
  const businessIds = [...new Set(banners.map((banner) => String(banner.business_id)))];
  if (!businessIds.length) return [];
  const businessQuery = await supabase
    .from('Business')
    .select('id, slug, displayName, businessName, status')
    .in('id', businessIds)
    .eq('status', 'Active');
  const byId = new Map(
    ((businessQuery.data ?? []) as Array<{
      id: string;
      slug?: string | null;
      displayName?: string | null;
      businessName?: string | null;
    }>).map((business) => [business.id, business])
  );
  return banners.flatMap((banner) => {
    const business = byId.get(String(banner.business_id));
    if (!business) return [];
    const businessName = (business.displayName || business.businessName || 'Business').trim();
    return [
      {
        id: banner.id,
        imageUrl: String(banner.image_url),
        businessId: business.id,
        businessName,
        businessSlug: business.slug ?? null,
      },
    ];
  });
}
