'use server';

import { createDataClient } from '@/utils/supabase/server';
import { loadCategoryBanners, type SponsoredBannerView } from '@/lib/sponsorships.server';

export async function getCategorySponsoredBanners(categoryKey: string): Promise<{
  success: boolean;
  banners: SponsoredBannerView[];
}> {
  const key = categoryKey.trim();
  if (!key || key.toLowerCase() === 'all') return { success: true, banners: [] };
  try {
    const supabase = await createDataClient();
    const banners = await loadCategoryBanners(supabase, key);
    return { success: true, banners };
  } catch (error) {
    console.error('Category banner lookup failed:', error);
    return { success: false, banners: [] };
  }
}
