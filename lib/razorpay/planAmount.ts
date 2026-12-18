import 'server-only';

import { MERCHANT_PLANS, type BillingCycle, type MerchantPlan } from '@/lib/razorpay/plans';
import { findPlanById, planOfferInr } from '@/lib/pricing/catalog';

export async function getPlanAmountInPaise(
  plan: MerchantPlan,
  billingCycle: BillingCycle,
): Promise<number> {
  const { getSiteConfig } = await import('@/lib/siteConfig');
  const config = await getSiteConfig();
  const catalogPlan = findPlanById(config.pricing.plans, plan);
  if (!catalogPlan || !catalogPlan.enabled) {
    throw new Error('This plan is not available for purchase.');
  }
  const rupees = planOfferInr(catalogPlan, billingCycle);
  const fallback = MERCHANT_PLANS[plan].prices[billingCycle].amountInPaise;
  const catalogDefaultInr = Math.round(fallback / 100);
  const minOfferInr = Math.max(100, Math.floor(catalogDefaultInr * 0.5));
  // Refuse near-zero misconfig — charge catalog default instead of undercharging.
  if (!Number.isFinite(rupees) || rupees < minOfferInr) return fallback;
  return Math.round(rupees) * 100;
}

export async function assertPlanPurchasable(
  plan: MerchantPlan,
  billingCycle: BillingCycle,
): Promise<{ amountInPaise: number; planName: string }> {
  const { getSiteConfig } = await import('@/lib/siteConfig');
  const config = await getSiteConfig();
  const catalogPlan = findPlanById(config.pricing.plans, plan);
  if (!catalogPlan || !catalogPlan.enabled) {
    throw new Error('This plan is not available for purchase.');
  }
  if (billingCycle !== 'monthly' && billingCycle !== 'annual') {
    throw new Error('Invalid billing cycle.');
  }
  const amountInPaise = await getPlanAmountInPaise(plan, billingCycle);
  return { amountInPaise, planName: catalogPlan.name };
}
