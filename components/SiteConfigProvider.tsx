'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  DEFAULT_SITE_CONFIG,
  type SiteConfig,
  type SiteContact,
  type SitePricing,
} from '@/lib/siteConfigShared';

const SiteConfigContext = createContext<SiteConfig>(DEFAULT_SITE_CONFIG);

export function SiteConfigProvider({
  value,
  children,
}: {
  value: SiteConfig;
  children: ReactNode;
}) {
  const [config, setConfig] = useState(value);
  const fresh = useRef(false);

  useEffect(() => {
    if (fresh.current) return;
    setConfig(value);
  }, [value]);

  useEffect(() => {
    let cancelled = false;
    const pull = () => {
      fetch('/api/site-config', { cache: 'no-store' })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (cancelled || !data?.contact?.email) return;
          fresh.current = true;
          setConfig((current) => ({
            ...current,
            pricing: data.pricing ?? current.pricing,
            contact: data.contact,
            features: data.features ?? current.features,
            media: { ...current.media, ...(data.media || {}) },
          }));
        })
        .catch(() => undefined);
    };
    pull();
    const onVisible = () => {
      if (document.visibilityState === 'visible') pull();
    };
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(pull, 10 * 60 * 1000);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, []);

  return <SiteConfigContext.Provider value={config}>{children}</SiteConfigContext.Provider>;
}

export function useSiteConfig(): SiteConfig {
  return useContext(SiteConfigContext);
}

export function useSiteContact(): SiteContact {
  return useSiteConfig().contact;
}

export function useSitePricing(): SitePricing & {
  monthlyDiscount: number;
  annualDiscount: number;
  annualPerMonth: number;
} {
  const pricing = useSiteConfig().pricing;
  const percent = (retail: number, offer: number) =>
    retail > 0 ? Number((((retail - offer) / retail) * 100).toFixed(0)) : 0;
  const plans = pricing.plans?.length ? pricing.plans : [];
  const maxAnnualDiscount = plans.reduce((max, plan) => {
    if (!plan.enabled) return max;
    return Math.max(max, percent(plan.annual.retailInr, plan.annual.offerInr));
  }, percent(pricing.proAnnualRetail, pricing.proAnnual));
  const growth = plans.find((plan) => plan.id === 'growth');
  return {
    ...pricing,
    monthlyDiscount: percent(
      growth?.monthly.retailInr ?? pricing.growthMonthlyRetail,
      growth?.monthly.offerInr ?? pricing.growthMonthly,
    ),
    annualDiscount: maxAnnualDiscount,
    annualPerMonth: Math.max(
      1,
      Math.round((growth?.annual.offerInr ?? pricing.proAnnual) / 12),
    ),
  };
}
