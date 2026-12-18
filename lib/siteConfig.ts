import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { createServiceClient } from '@/lib/supabase/service';
import { getPublicSupabase } from '@/lib/supabase/public';
import { s3Env } from '@/lib/media/env';
import {
  DEFAULT_SITE_CONFIG,
  SITE_CONFIG_ID,
  parseSiteConfig,
  type SiteConfig,
} from '@/lib/siteConfigShared';

export {
  DEFAULT_SITE_CONFIG,
  SITE_CONFIG_ID,
  parseSiteConfig,
  publicSiteConfig,
} from '@/lib/siteConfigShared';
export type {
  MediaProvider,
  SiteBilling,
  SiteConfig,
  SiteContact,
  SiteFeatures,
  SiteMedia,
  SitePricing,
} from '@/lib/siteConfigShared';

const SITE_CONFIG_TAG = 'site-config';

/** Public pages that print the company name, email, phone, or address. */
const SITE_CONFIG_PATHS = [
  '/',
  '/contact',
  '/about',
  '/privacy',
  '/terms',
  '/policy',
  '/cancellation-refund',
  '/shipping-delivery',
  '/data-safety',
  '/account-deletion',
] as const;

/** Drop any page that printed contact, pricing, or feature flags from this config. */
export function clearSiteConfigCache() {
  revalidateTag(SITE_CONFIG_TAG, 'max');
  revalidatePath('/', 'layout');
  for (const path of SITE_CONFIG_PATHS) {
    if (path !== '/') revalidatePath(path);
  }
}

function withStorageReady(config: SiteConfig): SiteConfig {
  return {
    ...config,
    media: {
      provider: config.media.provider,
      ready: s3Env().ready,
    },
  };
}

async function readSiteConfig(): Promise<SiteConfig> {
  const client = createServiceClient() ?? getPublicSupabase();
  const { data, error } = await client
    .from('site_config')
    .select('config')
    .eq('id', SITE_CONFIG_ID)
    .maybeSingle();
  if (error || !data) throw new Error(error?.message || 'Site config is missing');
  return parseSiteConfig((data as { config?: unknown }).config);
}

const readCachedSiteConfig = unstable_cache(readSiteConfig, ['site-config-v1'], {
  revalidate: 900,
  tags: [SITE_CONFIG_TAG],
});

export async function getSiteConfig(): Promise<SiteConfig> {
  try {
    return withStorageReady(await readCachedSiteConfig());
  } catch {
    return withStorageReady(DEFAULT_SITE_CONFIG);
  }
}

export async function saveSiteConfig(config: SiteConfig): Promise<{ ok: true } | { ok: false; error: string }> {
  const client = createServiceClient();
  if (!client) return { ok: false, error: 'Site configuration storage is not available.' };
  const next = parseSiteConfig(config);
  const { error } = await client.from('site_config').upsert(
    {
      id: SITE_CONFIG_ID,
      config: next,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );
  if (error) {
    console.error('[siteConfig] save failed:', error.message);
    return { ok: false, error: 'Could not save settings right now. Please try again.' };
  }
  clearSiteConfigCache();
  return { ok: true };
}

export async function saveMonthlyPlanId(
  planId: string,
  merchantPlan: 'growth' | 'pro' | 'priority_plus' = 'growth',
): Promise<void> {
  const current = await getSiteConfig();
  await saveSiteConfig({
    ...current,
    billing: {
      razorpayMonthlyPlanId:
        merchantPlan === 'growth' ? planId : current.billing.razorpayMonthlyPlanId,
      razorpayPlanIds: {
        ...current.billing.razorpayPlanIds,
        [merchantPlan]: {
          ...(current.billing.razorpayPlanIds?.[merchantPlan] || {}),
          monthly: planId,
        },
      },
    },
  });
}

export async function isPromoteBusinessOnlineEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.features.promoteBusinessOnline;
}
