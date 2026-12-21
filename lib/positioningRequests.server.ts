import 'server-only';

import { primaryBusinessCategory } from '@/lib/categoryTree';
import { createServiceClient } from '@/lib/supabase/service';

export type PositioningKind = 'ranking' | 'banner';
export type PositioningSurface = 'home' | 'results' | 'both';
export type PositioningStatus = 'new' | 'contacted' | 'closed';

export type PositioningCategory = {
  id: string;
  name: string;
  parentName: string | null;
};

export type PositioningRequest = {
  id: string;
  businessId: string;
  businessName: string;
  city: string | null;
  phone: string | null;
  kind: PositioningKind;
  categoryId: string | null;
  categoryName: string;
  surface: PositioningSurface | null;
  position: number | null;
  message: string;
  contactPhone: string | null;
  status: PositioningStatus;
  adminNote: string | null;
  createdAt: string;
};

type RequestRow = {
  id: string;
  business_id: string;
  kind: PositioningKind;
  category_id: string | null;
  category_name: string;
  surface: PositioningSurface | null;
  position: number | null;
  message: string;
  contact_phone: string | null;
  status: PositioningStatus;
  admin_note: string | null;
  created_at: string;
};

function fail(error: string) {
  return { success: false as const, error };
}

function mapRequest(
  row: RequestRow,
  business?: { name?: string | null; city?: string | null; phone?: string | null },
): PositioningRequest {
  return {
    id: row.id,
    businessId: row.business_id,
    businessName: business?.name?.trim() || 'Business',
    city: business?.city || null,
    phone: business?.phone || row.contact_phone || null,
    kind: row.kind,
    categoryId: row.category_id,
    categoryName: row.category_name,
    surface: row.surface,
    position: row.position,
    message: row.message,
    contactPhone: row.contact_phone,
    status: row.status,
    adminNote: row.admin_note,
    createdAt: row.created_at,
  };
}

async function businessLabel(businessId: string) {
  const supabase = createServiceClient();
  if (!supabase) {
    return {
      name: 'Business',
      city: null as string | null,
      phone: null as string | null,
      category: null as string | null,
    };
  }
  const { data } = await supabase
    .from('Business')
    .select('displayName, businessName, city, publicPhone, mobile, category')
    .eq('id', businessId)
    .maybeSingle();
  return {
    name: String(data?.displayName || data?.businessName || 'Business'),
    city: (data?.city as string | null) ?? null,
    phone: String(data?.publicPhone || data?.mobile || '') || null,
    category: (data?.category as string | null) ?? null,
  };
}

function categoryLeafName(stored?: string | null) {
  const primary = primaryBusinessCategory(stored);
  return (primary.split('›').pop() || primary).trim();
}

async function resolveBusinessCategory(businessId: string): Promise<PositioningCategory | null> {
  const supabase = createServiceClient();
  if (!supabase) return null;
  const business = await businessLabel(businessId);
  const leaf = categoryLeafName(business.category);
  if (!leaf) return null;
  const { data: rows } = await supabase
    .from('categories')
    .select('id, name, parent_id, status')
    .eq('status', 'Active')
    .ilike('name', leaf)
    .limit(5);
  const byName =
    (rows ?? []).find((row) => row.name.trim().toLowerCase() === leaf.toLowerCase()) ||
    (rows ?? [])[0];
  if (!byName?.id) return { id: '', name: leaf, parentName: null };
  let parentName: string | null = null;
  if (byName.parent_id) {
    const { data: parent } = await supabase
      .from('categories')
      .select('name')
      .eq('id', byName.parent_id)
      .maybeSingle();
    parentName = parent?.name || null;
  }
  return { id: byName.id, name: byName.name, parentName };
}

export async function listPositioningCategories(): Promise<PositioningCategory[]> {
  const supabase = createServiceClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('categories')
    .select('id, name, parent_id, status')
    .eq('status', 'Active')
    .order('name', { ascending: true })
    .limit(800);
  const rows = (data ?? []) as Array<{ id: string; name: string; parent_id: string | null }>;
  const names = new Map(rows.map((row) => [row.id, row.name]));
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    parentName: row.parent_id ? names.get(row.parent_id) || null : null,
  }));
}

export async function positioningDesk(businessId: string) {
  const supabase = createServiceClient();
  if (!supabase) return fail('FinderB could not open enquiries right now.');
  const [{ data }, categories, business, businessCategory] = await Promise.all([
    supabase
      .from('positioning_requests')
      .select('id, business_id, kind, category_id, category_name, surface, position, message, contact_phone, status, admin_note, created_at')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .limit(20),
    listPositioningCategories(),
    businessLabel(businessId),
    resolveBusinessCategory(businessId),
  ]);
  return {
    success: true as const,
    requests: ((data ?? []) as RequestRow[]).map((row) => mapRequest(row, business)),
    categories,
    businessCategory,
    phone: business.phone,
  };
}

export async function submitPositioningRequest(
  businessId: string,
  input: {
    kind?: unknown;
    categoryId?: unknown;
    surface?: unknown;
    position?: unknown;
    message?: unknown;
    contactPhone?: unknown;
  },
) {
  const supabase = createServiceClient();
  if (!supabase) return fail('FinderB could not save this enquiry right now.');
  const kind = input.kind === 'banner' ? 'banner' : input.kind === 'ranking' ? 'ranking' : null;
  if (!kind) return fail('Choose a sponsored ranking or a category banner.');
  let categoryId: string | null = String(input.categoryId || '').trim() || null;
  let categoryName = '';
  if (categoryId) {
    const { data: category } = await supabase
      .from('categories')
      .select('id, name, status')
      .eq('id', categoryId)
      .maybeSingle();
    if (!category?.id || category.status === 'Inactive') return fail('That category is not available.');
    categoryName = category.name;
  } else {
    const own = await resolveBusinessCategory(businessId);
    if (!own?.name) return fail('Add a category to your listing before sending this enquiry.');
    categoryId = own.id || null;
    categoryName = own.name;
  }
  const message = String(input.message || '').trim();
  if (message.length < 20) return fail('Tell us a little more. At least 20 characters.');
  if (message.length > 800) return fail('Keep the note under 800 characters.');
  let surface: PositioningSurface | null = null;
  let position: number | null = null;
  if (kind === 'ranking') {
    surface = input.surface === 'home' || input.surface === 'results' || input.surface === 'both' ? input.surface : null;
    if (!surface) return fail('Choose where the ranking should appear.');
    const rawPosition = Number(input.position);
    position = rawPosition >= 1 && rawPosition <= 3 ? rawPosition : null;
  }
  const phone = String(input.contactPhone || '').replace(/[^\d+]/g, '').slice(0, 16);
  let duplicateQuery = supabase
    .from('positioning_requests')
    .select('id')
    .eq('business_id', businessId)
    .eq('kind', kind)
    .eq('status', 'new')
    .limit(1);
  if (categoryId) duplicateQuery = duplicateQuery.eq('category_id', categoryId);
  else duplicateQuery = duplicateQuery.eq('category_name', categoryName);
  const duplicate = await duplicateQuery;
  if ((duplicate.data ?? []).length) {
    return fail('You already have an open enquiry for this. FinderB will reply on that one.');
  }
  const { error } = await supabase.from('positioning_requests').insert({
    business_id: businessId,
    kind,
    category_id: categoryId || null,
    category_name: categoryName,
    surface,
    position,
    message,
    contact_phone: phone || null,
    status: 'new',
  });
  if (error) {
    console.error('[positioning request]', error.message);
    return fail('The enquiry could not be saved. Try again.');
  }
  return positioningDesk(businessId);
}

export async function listPositioningRequestsForAdmin(kind?: string) {
  const supabase = createServiceClient();
  if (!supabase) return fail('Database is not configured.');
  let query = supabase
    .from('positioning_requests')
    .select('id, business_id, kind, category_id, category_name, surface, position, message, contact_phone, status, admin_note, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (kind === 'ranking' || kind === 'banner') query = query.eq('kind', kind);
  const { data, error } = await query;
  if (error) return fail(error.message);
  const rows = (data ?? []) as RequestRow[];
  const ids = [...new Set(rows.map((row) => row.business_id))];
  const businesses = ids.length
    ? await supabase
        .from('Business')
        .select('id, displayName, businessName, city, publicPhone, mobile')
        .in('id', ids)
    : { data: [] };
  const byId = new Map(
    ((businesses.data ?? []) as Array<{
      id: string;
      displayName?: string | null;
      businessName?: string | null;
      city?: string | null;
      publicPhone?: string | null;
      mobile?: string | null;
    }>).map((business) => [
      business.id,
      {
        name: business.displayName || business.businessName || 'Business',
        city: business.city || null,
        phone: business.publicPhone || business.mobile || null,
      },
    ]),
  );
  return {
    success: true as const,
    requests: rows.map((row) => mapRequest(row, byId.get(row.business_id))),
  };
}

export async function updatePositioningRequest(
  id: string,
  status: unknown,
  adminNote: unknown,
) {
  const supabase = createServiceClient();
  if (!supabase) return fail('Database is not configured.');
  if (status !== 'new' && status !== 'contacted' && status !== 'closed') {
    return fail('Choose a valid status.');
  }
  const note = String(adminNote || '').trim().slice(0, 500);
  const { error } = await supabase
    .from('positioning_requests')
    .update({
      status,
      admin_note: note || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) return fail(error.message);
  return { success: true as const };
}
