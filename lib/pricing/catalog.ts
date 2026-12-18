import { formatInr, GROWTH_PRO_FEATURES } from '@/lib/pricing/growthPro';

export type PaidPlanId = 'growth' | 'pro' | 'priority_plus';
export type BillingCycle = 'monthly' | 'annual';

export type PlanPricePoint = {
  offerInr: number;
  retailInr: number;
};

export type PricingPlanDefinition = {
  id: PaidPlanId;
  name: string;
  badge: string;
  tagline: string;
  cta: string;
  enabled: boolean;
  sortOrder: number;
  accent: 'blue' | 'green' | 'purple';
  features: string[];
  monthly: PlanPricePoint;
  annual: PlanPricePoint;
};

/** Defaults match the FinderB pricing reference (Growth / Pro / Priority Plus). */
export const DEFAULT_PRICING_PLANS: PricingPlanDefinition[] = [
  {
    id: 'growth',
    name: 'Growth',
    badge: 'ESSENTIAL',
    tagline: 'Full power, pay as you grow',
    cta: 'Get Growth',
    enabled: true,
    sortOrder: 1,
    accent: 'blue',
    features: [...GROWTH_PRO_FEATURES],
    monthly: { offerInr: 999, retailInr: 2000 },
    annual: { offerInr: 7188, retailInr: 24000 },
  },
  {
    id: 'pro',
    name: 'Pro',
    badge: 'MOST POPULAR',
    tagline: 'Our best rate — built for serious growth',
    cta: 'Go Pro',
    enabled: true,
    sortOrder: 2,
    accent: 'green',
    features: [...GROWTH_PRO_FEATURES],
    monthly: { offerInr: 1499, retailInr: 3500 },
    annual: { offerInr: 11988, retailInr: 42000 },
  },
  {
    id: 'priority_plus',
    name: 'Priority Plus',
    badge: 'FLAGSHIP',
    tagline: 'Maximum visibility for ambitious brands',
    cta: 'Get Priority Plus',
    enabled: true,
    sortOrder: 3,
    accent: 'purple',
    features: [...GROWTH_PRO_FEATURES],
    monthly: { offerInr: 2999, retailInr: 6000 },
    annual: { offerInr: 21588, retailInr: 72000 },
  },
];

export const PAID_PLAN_IDS: PaidPlanId[] = ['growth', 'pro', 'priority_plus'];

export function isPaidPlanId(value: string | null | undefined): value is PaidPlanId {
  return value === 'growth' || value === 'pro' || value === 'priority_plus';
}

/**
 * Normalize stored Business.selectedPlan + billingCycle to a catalog plan id.
 * Legacy rows used selectedPlan=`pro` for both Growth (monthly) and Pro (annual).
 */
export function normalizePaidPlanId(
  selectedPlan?: string | null,
  billingCycle?: string | null,
): PaidPlanId | null {
  const plan = String(selectedPlan || '').toLowerCase().trim();
  const cycle = String(billingCycle || '').toLowerCase().trim();
  if (plan === 'free' || plan === 'starter' || !plan) return null;
  if (plan === 'priority_plus' || plan === 'priority-plus' || plan === 'priorityplus') {
    return 'priority_plus';
  }
  if (plan === 'growth') return 'growth';
  // Pro monthly is a real catalog tier now. Legacy monthly-`pro`→growth rows were
  // migrated to selectedPlan=`growth` in supabase/pricing_plans_three_tier.sql.
  if (plan === 'pro') return 'pro';
  void cycle;
  return null;
}

export function discountPercent(retail: number, offer: number): number {
  if (!Number.isFinite(retail) || retail <= 0) return 0;
  if (!Number.isFinite(offer) || offer < 0) return 0;
  return Number((((retail - offer) / retail) * 100).toFixed(0));
}

export function annualEffectiveMonthly(annualOfferInr: number): number {
  return Math.max(1, Math.round(annualOfferInr / 12));
}

export function annualSavingsVsMonthly(monthlyOfferInr: number, annualOfferInr: number): number {
  return Math.max(0, monthlyOfferInr * 12 - annualOfferInr);
}

export function planOfferInr(plan: PricingPlanDefinition, cycle: BillingCycle): number {
  return cycle === 'annual' ? plan.annual.offerInr : plan.monthly.offerInr;
}

export function planRetailInr(plan: PricingPlanDefinition, cycle: BillingCycle): number {
  return cycle === 'annual' ? plan.annual.retailInr : plan.monthly.retailInr;
}

export function findPlanById(
  plans: PricingPlanDefinition[],
  id: PaidPlanId,
): PricingPlanDefinition | undefined {
  return plans.find((plan) => plan.id === id);
}

export function enabledPlansSorted(plans: PricingPlanDefinition[]): PricingPlanDefinition[] {
  return plans
    .filter((plan) => plan.enabled)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function formatPlanPriceLabel(amountInr: number, cycle: BillingCycle): string {
  if (cycle === 'annual') {
    return `${formatInr(amountInr)}/yr`;
  }
  return `${formatInr(amountInr)}/mo`;
}

export { formatInr };
