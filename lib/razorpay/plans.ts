import {
  DEFAULT_PRICING_PLANS,
  findPlanById,
  formatInr,
  isPaidPlanId,
  normalizePaidPlanId,
  type BillingCycle,
  type PaidPlanId,
  type PricingPlanDefinition,
} from '@/lib/pricing/catalog';

export type { BillingCycle };
export type MerchantPlan = PaidPlanId;

export const MERCHANT_PLANS: Record<
  MerchantPlan,
  {
    id: MerchantPlan;
    name: string;
    description: string;
    prices: Record<BillingCycle, { amountInPaise: number; display: string }>;
    retailPrices: Record<BillingCycle, number>;
    features: string[];
  }
> = Object.fromEntries(
  DEFAULT_PRICING_PLANS.map((plan) => [
    plan.id,
    {
      id: plan.id,
      name: plan.name,
      description: plan.tagline,
      prices: {
        monthly: {
          amountInPaise: plan.monthly.offerInr * 100,
          display: formatInr(plan.monthly.offerInr),
        },
        annual: {
          amountInPaise: plan.annual.offerInr * 100,
          display: formatInr(plan.annual.offerInr),
        },
      },
      retailPrices: {
        monthly: plan.monthly.retailInr,
        annual: plan.annual.retailInr,
      },
      features: plan.features.slice(),
    },
  ]),
) as Record<MerchantPlan, (typeof MERCHANT_PLANS)[MerchantPlan]>;

export function getPlanDisplayPrice(plan: MerchantPlan, billingCycle: BillingCycle): string {
  return MERCHANT_PLANS[plan].prices[billingCycle].display;
}

export function isValidBillingCycle(value: string): value is BillingCycle {
  return value === 'monthly' || value === 'annual';
}

export function isValidMerchantPlan(value: string): value is MerchantPlan {
  return isPaidPlanId(value);
}

/**
 * Resolve a merchant plan for display / entitlement of existing rows.
 * New checkouts always send growth|pro|priority_plus explicitly.
 * Legacy rows stored selectedPlan=`pro` for both Growth (monthly) and Pro (annual).
 */
export function coerceMerchantPlan(
  plan: string | null | undefined,
  billingCycle?: string | null,
): MerchantPlan | null {
  if (isValidMerchantPlan(String(plan || ''))) {
    return plan as MerchantPlan;
  }
  return normalizePaidPlanId(plan, billingCycle);
}

export function planDefinitionFromCatalog(
  plans: PricingPlanDefinition[],
  plan: MerchantPlan,
): PricingPlanDefinition | undefined {
  return findPlanById(plans, plan);
}

/** Monthly plans use Razorpay Subscriptions + e-mandate auto-debit. */
export function isMonthlyMandateBilling(billingCycle: BillingCycle): boolean {
  return billingCycle === 'monthly';
}

/** Shown on Razorpay mandate consent — avoids the default 100-year Razorpay max. */
export const MANDATE_VALIDITY_YEARS = 5;

/** Monthly billing cycles for mandate window (use total_count, not end_at). */
export const MANDATE_TOTAL_MONTHLY_CYCLES = MANDATE_VALIDITY_YEARS * 12;

/**
 * Resolve Razorpay subscription plan id for monthly billing.
 * Annual billing uses one-time orders — no plan id required.
 */
export function getRazorpayPlanId(
  plan: MerchantPlan,
  billingCycle: BillingCycle,
  storedIds?: Partial<Record<PaidPlanId, { monthly?: string | null }>> | null,
): string {
  if (billingCycle !== 'monthly') {
    throw new Error('Annual billing uses one-time checkout; no subscription plan ID required.');
  }

  const fromConfig = storedIds?.[plan]?.monthly?.trim();
  if (fromConfig) return fromConfig;

  if (plan === 'growth') {
    const envGrowth =
      process.env.RAZORPAY_PLAN_ID_GROWTH_MONTHLY?.trim() ||
      process.env.RAZORPAY_PLAN_ID_PRO_MONTHLY?.trim();
    if (envGrowth) return envGrowth;
  }
  if (plan === 'pro') {
    const envPro = process.env.RAZORPAY_PLAN_ID_PRO_TIER_MONTHLY?.trim();
    if (envPro) return envPro;
  }
  if (plan === 'priority_plus') {
    const envPriority = process.env.RAZORPAY_PLAN_ID_PRIORITY_PLUS_MONTHLY?.trim();
    if (envPriority) return envPriority;
  }

  throw new Error('Monthly auto-debit is not available right now. Please contact support.');
}
