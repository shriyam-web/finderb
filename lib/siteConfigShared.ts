import { LEGAL_COMPANY, SHOW_COMPANY_ADDRESS, SHOW_COMPANY_PHONE } from '@/lib/legalContent';
import {
  DEFAULT_PRICING_PLANS,
  isPaidPlanId,
  type PaidPlanId,
  type PricingPlanDefinition,
} from '@/lib/pricing/catalog';

export const SITE_CONFIG_ID = 'finderb';

export type SitePricing = {
  /** @deprecated Prefer `plans`. Kept as mirrors of Growth monthly / Pro annual for older clients. */
  growthMonthly: number;
  growthMonthlyRetail: number;
  proAnnual: number;
  proAnnualRetail: number;
  plans: PricingPlanDefinition[];
};

export type SiteContact = {
  companyName: string;
  brand: string;
  email: string;
  phone: string;
  phoneDisplay: string;
  showPhone: boolean;
  addressLine1: string;
  addressLine2: string;
  country: string;
  pincode: string;
  showAddress: boolean;
  hoursWeekdays: string;
  hoursSaturday: string;
  hoursSunday: string;
  grievanceName: string;
  grievanceEmail: string;
  grievanceResponse: string;
};

export type SiteFeatures = {
  promoteBusinessOnline: boolean;
};

export type MediaProvider = 'cloudinary' | 's3';

/** `ready` is calculated on the server. Saved JSON cannot turn it on. */
export type SiteMedia = {
  provider: MediaProvider;
  ready: boolean;
};

export type SiteBilling = {
  /** Legacy single monthly plan id (Growth). Prefer razorpayPlanIds. */
  razorpayMonthlyPlanId: string | null;
  /** Per paid plan × monthly Razorpay subscription plan ids. */
  razorpayPlanIds: Partial<Record<PaidPlanId, { monthly?: string | null }>>;
};

export type SiteConfig = {
  pricing: SitePricing;
  contact: SiteContact;
  features: SiteFeatures;
  media: SiteMedia;
  billing: SiteBilling;
};

function money(value: unknown, fallback: number, minRupees = 1): number {
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount)) return fallback;
  const rupees = Math.round(amount);
  if (rupees < minRupees || rupees > 10_000_000) return fallback;
  return rupees;
}

/** Offer prices cannot drop below ₹100 or 50% of the catalog default (whichever is higher). */
function minOfferFloor(catalogDefaultOffer: number): number {
  return Math.max(100, Math.floor(catalogDefaultOffer * 0.5));
}

function text(value: unknown, fallback: string, max = 180): string {
  const next = String(value ?? '').trim();
  if (!next) return fallback;
  return next.slice(0, max);
}

function flag(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  return fallback;
}

function featureList(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback.slice();
  const out: string[] = [];
  for (const item of value) {
    const line = String(item ?? '')
      .trim()
      .slice(0, 160);
    if (line) out.push(line);
  }
  return out.length ? out.slice(0, 40) : fallback.slice();
}

function accentOf(value: unknown, fallback: PricingPlanDefinition['accent']): PricingPlanDefinition['accent'] {
  if (value === 'blue' || value === 'green' || value === 'purple') return value;
  return fallback;
}

function pricePoint(
  raw: unknown,
  fallback: { offerInr: number; retailInr: number },
): { offerInr: number; retailInr: number } {
  const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const offerFloor = minOfferFloor(fallback.offerInr);
  const offerInr = money(row.offerInr ?? row.offer, fallback.offerInr, offerFloor);
  const retailInr = money(
    row.retailInr ?? row.retail,
    Math.max(fallback.retailInr, offerInr),
    offerInr,
  );
  return { offerInr, retailInr: Math.max(retailInr, offerInr) };
}

function parsePlans(raw: unknown, legacy: {
  growthMonthly: number;
  growthMonthlyRetail: number;
  proAnnual: number;
  proAnnualRetail: number;
}): PricingPlanDefinition[] {
  const defaults = DEFAULT_PRICING_PLANS.map((plan) => {
    if (plan.id === 'growth') {
      return {
        ...plan,
        monthly: {
          offerInr: legacy.growthMonthly || plan.monthly.offerInr,
          retailInr: legacy.growthMonthlyRetail || plan.monthly.retailInr,
        },
      };
    }
    if (plan.id === 'pro') {
      return {
        ...plan,
        annual: {
          offerInr: legacy.proAnnual || plan.annual.offerInr,
          retailInr: legacy.proAnnualRetail || plan.annual.retailInr,
        },
      };
    }
    return { ...plan, features: plan.features.slice() };
  });

  if (!Array.isArray(raw) || raw.length === 0) return defaults;

  const byId = new Map<PaidPlanId, PricingPlanDefinition>();
  for (const def of defaults) byId.set(def.id, def);

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const idRaw = String(row.id || '')
      .toLowerCase()
      .trim()
      .replace(/-/g, '_');
    if (!isPaidPlanId(idRaw)) continue;
    const base = byId.get(idRaw) || defaults.find((p) => p.id === idRaw)!;
    byId.set(idRaw, {
      id: idRaw,
      name: text(row.name, base.name, 40),
      badge: text(row.badge, base.badge, 32).toUpperCase(),
      tagline: text(row.tagline, base.tagline, 120),
      cta: text(row.cta, base.cta, 40),
      enabled: flag(row.enabled, base.enabled),
      sortOrder: Math.max(0, Math.min(99, Math.round(Number(row.sortOrder ?? base.sortOrder)) || base.sortOrder)),
      accent: accentOf(row.accent, base.accent),
      features: featureList(row.features, base.features),
      monthly: pricePoint(row.monthly, base.monthly),
      annual: pricePoint(row.annual, base.annual),
    });
  }

  return Array.from(byId.values()).sort((a, b) => a.sortOrder - b.sortOrder);
}

function mirrorLegacyFields(plans: PricingPlanDefinition[]) {
  const growth = plans.find((p) => p.id === 'growth') || DEFAULT_PRICING_PLANS[0];
  const pro = plans.find((p) => p.id === 'pro') || DEFAULT_PRICING_PLANS[1];
  return {
    growthMonthly: growth.monthly.offerInr,
    growthMonthlyRetail: growth.monthly.retailInr,
    proAnnual: pro.annual.offerInr,
    proAnnualRetail: pro.annual.retailInr,
  };
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  pricing: {
    ...mirrorLegacyFields(DEFAULT_PRICING_PLANS),
    plans: DEFAULT_PRICING_PLANS.map((plan) => ({
      ...plan,
      features: plan.features.slice(),
      monthly: { ...plan.monthly },
      annual: { ...plan.annual },
    })),
  },
  contact: {
    companyName: LEGAL_COMPANY.name,
    brand: LEGAL_COMPANY.brand,
    email: LEGAL_COMPANY.email,
    phone: LEGAL_COMPANY.phone,
    phoneDisplay: LEGAL_COMPANY.phoneDisplay,
    showPhone: SHOW_COMPANY_PHONE,
    addressLine1: LEGAL_COMPANY.address.line1,
    addressLine2: LEGAL_COMPANY.address.line2,
    country: LEGAL_COMPANY.address.country,
    pincode: LEGAL_COMPANY.address.pincode,
    showAddress: SHOW_COMPANY_ADDRESS,
    hoursWeekdays: LEGAL_COMPANY.businessHours.weekdays,
    hoursSaturday: LEGAL_COMPANY.businessHours.saturday,
    hoursSunday: LEGAL_COMPANY.businessHours.sunday,
    grievanceName: LEGAL_COMPANY.grievanceOfficer.name,
    grievanceEmail: LEGAL_COMPANY.grievanceOfficer.email,
    grievanceResponse: LEGAL_COMPANY.grievanceOfficer.responseTime,
  },
  features: {
    promoteBusinessOnline: false,
  },
  media: {
    provider: 'cloudinary',
    ready: false,
  },
  billing: {
    razorpayMonthlyPlanId: null,
    razorpayPlanIds: {},
  },
};

export function mediaProviderOf(value: unknown): MediaProvider {
  return value === 's3' ? 's3' : 'cloudinary';
}

function parseRazorpayPlanIds(raw: unknown): SiteBilling['razorpayPlanIds'] {
  if (!raw || typeof raw !== 'object') return {};
  const out: SiteBilling['razorpayPlanIds'] = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isPaidPlanId(key)) continue;
    if (!value || typeof value !== 'object') continue;
    const monthly = String((value as { monthly?: unknown }).monthly || '').trim();
    out[key] = { monthly: monthly || null };
  }
  return out;
}

export function parseSiteConfig(raw: unknown): SiteConfig {
  const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const pricing = (row.pricing && typeof row.pricing === 'object' ? row.pricing : {}) as Record<string, unknown>;
  const contact = (row.contact && typeof row.contact === 'object' ? row.contact : {}) as Record<string, unknown>;
  const features = (row.features && typeof row.features === 'object' ? row.features : {}) as Record<string, unknown>;
  const media = (row.media && typeof row.media === 'object' ? row.media : {}) as Record<string, unknown>;
  const billing = (row.billing && typeof row.billing === 'object' ? row.billing : {}) as Record<string, unknown>;
  const base = DEFAULT_SITE_CONFIG;

  const legacy = {
    growthMonthly: money(
      pricing.growthMonthly,
      base.pricing.growthMonthly,
      minOfferFloor(base.pricing.growthMonthly),
    ),
    growthMonthlyRetail: money(
      pricing.growthMonthlyRetail,
      base.pricing.growthMonthlyRetail,
      minOfferFloor(base.pricing.growthMonthly),
    ),
    proAnnual: money(
      pricing.proAnnual,
      base.pricing.proAnnual,
      minOfferFloor(base.pricing.proAnnual),
    ),
    proAnnualRetail: money(
      pricing.proAnnualRetail,
      base.pricing.proAnnualRetail,
      minOfferFloor(base.pricing.proAnnual),
    ),
  };
  const plans = parsePlans(pricing.plans, legacy);
  const mirrors = mirrorLegacyFields(plans);
  const planId = String(billing.razorpayMonthlyPlanId || '').trim();
  const razorpayPlanIds = parseRazorpayPlanIds(billing.razorpayPlanIds);
  if (planId && !razorpayPlanIds.growth?.monthly) {
    razorpayPlanIds.growth = { ...(razorpayPlanIds.growth || {}), monthly: planId };
  }

  return {
    pricing: {
      ...mirrors,
      plans,
    },
    contact: {
      companyName: text(contact.companyName, base.contact.companyName),
      brand: text(contact.brand, base.contact.brand, 40),
      email: text(contact.email, base.contact.email),
      phone: text(contact.phone, base.contact.phone, 20),
      phoneDisplay: text(contact.phoneDisplay, base.contact.phoneDisplay, 32),
      showPhone: flag(contact.showPhone, base.contact.showPhone),
      addressLine1: text(contact.addressLine1, base.contact.addressLine1),
      addressLine2: text(contact.addressLine2, base.contact.addressLine2),
      country: text(contact.country, base.contact.country, 60),
      pincode: text(contact.pincode, base.contact.pincode, 12),
      showAddress: flag(contact.showAddress, base.contact.showAddress),
      hoursWeekdays: text(contact.hoursWeekdays, base.contact.hoursWeekdays),
      hoursSaturday: text(contact.hoursSaturday, base.contact.hoursSaturday),
      hoursSunday: text(contact.hoursSunday, base.contact.hoursSunday),
      grievanceName: text(contact.grievanceName, base.contact.grievanceName),
      grievanceEmail: text(contact.grievanceEmail, base.contact.grievanceEmail),
      grievanceResponse: text(contact.grievanceResponse, base.contact.grievanceResponse),
    },
    features: {
      promoteBusinessOnline: flag(features.promoteBusinessOnline, false),
    },
    media: {
      provider: mediaProviderOf(media.provider),
      ready: false,
    },
    billing: {
      razorpayMonthlyPlanId: planId || razorpayPlanIds.growth?.monthly || null,
      razorpayPlanIds,
    },
  };
}

export function publicSiteConfig(config: SiteConfig) {
  return {
    pricing: config.pricing,
    contact: config.contact,
    features: config.features,
    media: {
      provider: config.media.provider,
      ready: config.media.provider === 's3' && config.media.ready === true,
    },
  };
}
