export const SPONSORED_POSITION_COUNT = 3;
export const CATEGORY_FIXED_SLOT_MAX = SPONSORED_POSITION_COUNT;

export type CategoryFixedSlotRow = {
  fixed_slots?: number | null;
  position_1_business_id?: string | null;
  position_2_business_id?: string | null;
  position_3_business_id?: string | null;
  position_4_business_id?: string | null;
  position_5_business_id?: string | null;
};

export type SponsoredPlacementRow = {
  position?: number | null;
  business_id?: string | null;
  active?: boolean | null;
  allow_duplicate?: boolean | null;
  starts_at?: string | null;
  expires_at?: string | null;
};

export type SponsoredBannerDraft = {
  imageUrl?: string | null;
  businessId?: string | null;
  active?: boolean | null;
};

export function placementIsLive(
  row: SponsoredPlacementRow | null | undefined,
  now = Date.now()
): boolean {
  if (!row || row.active === false) return false;
  const businessId = typeof row.business_id === 'string' ? row.business_id.trim() : '';
  if (!businessId) return false;
  if (row.starts_at) {
    const start = Date.parse(row.starts_at);
    if (Number.isFinite(start) && start > now) return false;
  }
  if (row.expires_at) {
    const end = Date.parse(row.expires_at);
    if (Number.isFinite(end) && end <= now) return false;
  }
  return true;
}

/** Three slots. Empty positions stay null so later businesses keep their normal order. */
export function slotIdsFromPlacements(
  rows: SponsoredPlacementRow[] | null | undefined,
  now = Date.now()
): Array<string | null> {
  const slots: Array<string | null> = [null, null, null];
  const used = new Set<string>();
  const sorted = [...(rows ?? [])].sort(
    (a, b) => Number(a.position) - Number(b.position)
  );
  for (const row of sorted) {
    const position = Number(row.position);
    if (!Number.isInteger(position) || position < 1 || position > SPONSORED_POSITION_COUNT) continue;
    if (!placementIsLive(row, now) || slots[position - 1]) continue;
    const businessId = String(row.business_id).trim();
    if (used.has(businessId) && !row.allow_duplicate) continue;
    slots[position - 1] = businessId;
    used.add(businessId);
  }
  return slots;
}

export function getCategoryFixedSlotIds(
  row: CategoryFixedSlotRow | null | undefined
): Array<string | null> {
  if (!row) return [];
  const configured = Math.min(
    Math.max(Number(row.fixed_slots) || 0, 0),
    CATEGORY_FIXED_SLOT_MAX
  );
  const capacity = configured > 0 ? configured : CATEGORY_FIXED_SLOT_MAX;
  return [
    row.position_1_business_id,
    row.position_2_business_id,
    row.position_3_business_id,
  ]
    .slice(0, capacity)
    .map((id) => {
      const value = typeof id === 'string' ? id.trim() : '';
      return value || null;
    });
}

/** Place pinned merchants at their slot indexes. The same id may occupy two slots only when it is listed twice. */
export function applyFixedSlotOrder<T extends { id: string }>(
  items: T[],
  slotIds: Array<string | null | undefined>
): T[] {
  if (!items.length || !slotIds.some(Boolean)) return items;

  const byId = new Map(items.map((item) => [item.id, item]));
  const pinnedAt = new Map<number, T>();
  const consumed = new Map<string, number>();

  slotIds.forEach((id, index) => {
    if (!id) return;
    const item = byId.get(id);
    if (!item) return;
    pinnedAt.set(index, item);
    consumed.set(id, (consumed.get(id) ?? 0) + 1);
  });

  if (pinnedAt.size === 0) return items;

  const rest: T[] = [];
  const removed = new Map<string, number>();
  for (const item of items) {
    const needed = consumed.get(item.id) ?? 0;
    const done = removed.get(item.id) ?? 0;
    if (done < needed) {
      removed.set(item.id, done + 1);
      continue;
    }
    rest.push(item);
  }

  const highest = Math.max(...pinnedAt.keys());
  const total = Math.max(items.length, highest + 1);
  const result: T[] = [];
  let restIndex = 0;
  for (let index = 0; index < total; index += 1) {
    const pinned = pinnedAt.get(index);
    if (pinned) {
      result.push(pinned);
      continue;
    }
    if (restIndex < rest.length) {
      result.push(rest[restIndex]);
      restIndex += 1;
    }
  }
  while (restIndex < rest.length) {
    result.push(rest[restIndex]);
    restIndex += 1;
  }
  return result;
}

export function stampSponsored<T extends { id: string; sponsored?: boolean; sponsoredPosition?: number | null }>(
  items: T[],
  slotIds: Array<string | null | undefined>
): T[] {
  const positionById = new Map<string, number>();
  slotIds.forEach((id, index) => {
    if (!id || positionById.has(id)) return;
    positionById.set(id, index + 1);
  });
  return items.map((item) => {
    const position = positionById.get(item.id);
    if (!position) {
      return {
        ...item,
        sponsored: Boolean(item.sponsored),
        sponsoredPosition: item.sponsoredPosition ?? null,
      };
    }
    return { ...item, sponsored: true, sponsoredPosition: position };
  });
}

export function restoreSponsoredPositions<
  T extends { id: string; sponsoredPosition?: number | null },
>(items: T[]): T[] {
  const slotIds: Array<string | null> = [null, null, null];
  for (const item of items) {
    const position = Number(item.sponsoredPosition);
    if (position < 1 || position > SPONSORED_POSITION_COUNT) continue;
    if (!slotIds[position - 1]) slotIds[position - 1] = item.id;
  }
  return applyFixedSlotOrder(items, slotIds);
}

export function shufflePreservingFixedSlots<T extends { id: string }>(
  items: T[],
  slotIds: Array<string | null | undefined>,
  shuffle: (rows: T[]) => T[]
): T[] {
  const pinned = new Set(slotIds.filter((id): id is string => Boolean(id)));
  if (pinned.size === 0) return shuffle(items);
  const rest = items.filter((item) => !pinned.has(item.id));
  const pinnedItems = items.filter((item) => pinned.has(item.id));
  return applyFixedSlotOrder([...shuffle(rest), ...pinnedItems], slotIds);
}

export function validatePlacementDrafts(
  slots: Array<{
    position: number;
    businessId?: string | null;
    active?: boolean;
    allowDuplicate?: boolean;
    expiresAt?: string | null;
  }>
): string | null {
  const seen = new Map<string, number>();
  for (const slot of slots) {
    const businessId = slot.businessId?.trim() || '';
    if (!businessId || slot.active === false) continue;
    if (slot.expiresAt) {
      const end = Date.parse(slot.expiresAt);
      if (Number.isFinite(end) && end <= Date.now()) continue;
    }
    const previous = seen.get(businessId);
    if (previous && !slot.allowDuplicate) {
      return `Position ${slot.position} uses a business already assigned to position ${previous}. Turn on “Allow this business in another position” or choose a different business.`;
    }
    if (!seen.has(businessId)) seen.set(businessId, slot.position);
  }
  return null;
}

export function validateBannerDrafts(banners: SponsoredBannerDraft[]): string | null {
  const active = banners.filter((banner) => banner.active !== false);
  if (active.length > 3) {
    return 'Only 3 banners can be active in one category. Deactivate one before activating another.';
  }
  for (const banner of banners) {
    const image = banner.imageUrl?.trim() || '';
    const businessId = banner.businessId?.trim() || '';
    if (!image && !businessId && banner.active === false) continue;
    if (!businessId) return 'Choose the business profile each banner should open.';
    if (!image || image === 'Not Set') return 'Upload an image for each banner.';
  }
  return null;
}
