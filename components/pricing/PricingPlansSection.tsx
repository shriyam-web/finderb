'use client';

import {
  CompareCell,
  CurrentPlanBadge,
  EarlyBirdAppliedBadge,
  PricingCtaButton,
  PricingPlanCard,
} from '@/components/pricing/PricingPlanCard';
import { PricingPlanIcon } from '@/components/pricing/PricingPlanIcon';
import { MerchantAuthMain } from '@/components/business/MerchantAuthShell';
import {
  formatInr,
  FREE_LISTING_INCLUDED,
  FREE_LISTING_LOCKED,
  PLAN_COMPARE_ROWS,
  PRICING_PLANS,
} from '@/lib/pricing/growthPro';
import {
  annualEffectiveMonthly,
  annualSavingsVsMonthly,
  discountPercent,
  enabledPlansSorted,
  type BillingCycle,
  type PaidPlanId,
} from '@/lib/pricing/catalog';
import { useSitePricing } from '@/components/SiteConfigProvider';

export type PricingPlansSectionProps = {
  mode?: 'pricing' | 'register';
  loadingPlan?: string | null;
  onChoosePlan?: (plan: PaidPlanId, billing: BillingCycle) => void;
  /** @deprecated Use onChoosePlan */
  onChoosePro?: (billing: BillingCycle) => void;
  onChooseFree?: () => void;
  sectionId?: string;
  hideStarter?: boolean;
};

function toneForAccent(accent: string): 'free' | 'monthly' | 'annual' {
  if (accent === 'purple' || accent === 'green') return 'annual';
  return 'monthly';
}

export default function PricingPlansSection({
  mode = 'pricing',
  loadingPlan = null,
  onChoosePlan,
  onChoosePro,
  onChooseFree,
  sectionId = 'pricing-plans',
  hideStarter = false,
}: PricingPlansSectionProps) {
  const live = useSitePricing();
  const plans = enabledPlansSorted(live.plans || []);
  const isRegister = mode === 'register';
  const showStarter = !hideStarter;
  const sectionPad = isRegister ? 'pt-4 pb-3 sm:pt-5 sm:pb-4' : 'py-4 sm:py-5';
  const headerMb = isRegister ? 'mb-3' : 'mb-4';
  const comparePad = isRegister ? 'pt-3 pb-4 sm:pt-4 sm:pb-5' : 'py-4 sm:py-5';
  const gridCols =
    showStarter && plans.length >= 3
      ? 'lg:grid-cols-4'
      : plans.length >= 3
        ? 'lg:grid-cols-3'
        : showStarter
          ? 'lg:grid-cols-3'
          : 'lg:grid-cols-2';

  const choose = (plan: PaidPlanId, billing: BillingCycle) => {
    if (onChoosePlan) onChoosePlan(plan, billing);
    else onChoosePro?.(billing);
  };

  return (
    <>
      <section id={sectionId} className={`relative scroll-mt-24 ${sectionPad}`}>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#f5f2ed] via-[#faf8f5] to-[#fff9ed]"
          aria-hidden
        />
        <MerchantAuthMain className="relative z-10">
          <div className={`${headerMb} flex flex-wrap items-end justify-between gap-4`}>
            <div>
              <h2 className="pricing-section-title text-2xl font-bold tracking-[-0.02em] text-[#0a1520] sm:text-3xl">
                {isRegister ? 'Choose how you want to grow' : 'Pick your plan'}
              </h2>
              <p className="mt-1.5 text-sm font-medium text-[#5c4a3d]">
                Up to{' '}
                <span className="font-extrabold text-[#c1621a]">{live.annualDiscount}% off</span> MRP ·
                monthly or annual billing
              </p>
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#a89888]">
              INR · GST applicable
            </p>
          </div>

          <div className={`pricing-plans-grid grid grid-cols-1 ${gridCols} lg:items-stretch gap-4`}>
            {showStarter ? (
              <PricingPlanCard
                tone="free"
                badge={isRegister ? <EarlyBirdAppliedBadge /> : <CurrentPlanBadge />}
                icon={<PricingPlanIcon tone="free" />}
                name={PRICING_PLANS.free.name}
                tagline={PRICING_PLANS.free.tagline}
                price={
                  <p className="pricing-price text-[2.75rem] font-extrabold leading-none tracking-tight text-[#0a1520] tabular-nums sm:text-5xl">
                    {formatInr(0)}
                  </p>
                }
                featuresHeading="Included on Starter:"
                includedFeatures={FREE_LISTING_INCLUDED}
                lockedFeatures={FREE_LISTING_LOCKED}
                cta={
                  isRegister ? (
                    <PricingCtaButton variant="outline" onClick={onChooseFree}>
                      Get started
                    </PricingCtaButton>
                  ) : undefined
                }
              />
            ) : null}

            {plans.map((plan) => {
              const monthlyOff = discountPercent(plan.monthly.retailInr, plan.monthly.offerInr);
              const annualOff = discountPercent(plan.annual.retailInr, plan.annual.offerInr);
              const effectiveMo = annualEffectiveMonthly(plan.annual.offerInr);
              const saveVsMonthly = annualSavingsVsMonthly(
                plan.monthly.offerInr,
                plan.annual.offerInr,
              );
              const popular = plan.id === 'pro';
              const loadingKeyMonthly = `${plan.id}:monthly`;
              const loadingKeyAnnual = `${plan.id}:annual`;
              return (
                <div key={plan.id} className={popular ? 'pricing-plan-spotlight' : undefined}>
                  <PricingPlanCard
                    tone={toneForAccent(plan.accent)}
                    highlighted={popular}
                    badge={
                      <span className="inline-flex items-center rounded-full bg-[#fff3e0] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#9a5b12]">
                        {plan.badge}
                      </span>
                    }
                    discountPercent={Math.max(monthlyOff, annualOff)}
                    icon={<PricingPlanIcon tone={toneForAccent(plan.accent)} />}
                    name={plan.name}
                    tagline={plan.tagline}
                    price={
                      <div className="w-full space-y-4">
                        <div>
                          <div className="mb-1 flex items-center gap-2">
                            <p className="text-xs font-bold uppercase tracking-wide text-white/70">
                              Monthly
                            </p>
                            <span className="rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {monthlyOff}% OFF
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-white/45 line-through tabular-nums">
                            {formatInr(plan.monthly.retailInr)}/mo
                          </p>
                          <p className="mt-1 text-3xl font-extrabold tabular-nums text-[#f9b864]">
                            {formatInr(plan.monthly.offerInr)}
                            <span className="ml-1 text-sm font-bold text-white/60">/mo</span>
                          </p>
                          <PricingCtaButton
                            variant="navy"
                            disabled={loadingPlan !== null}
                            onClick={() => choose(plan.id, 'monthly')}
                          >
                            {loadingPlan === loadingKeyMonthly || loadingPlan === 'monthly'
                              ? 'Please wait…'
                              : hideStarter
                                ? `Upgrade · Monthly`
                                : `${plan.cta} · Monthly`}
                          </PricingCtaButton>
                        </div>
                        <div className="rounded-xl border border-white/15 bg-[#153551]/35 p-3">
                          <div className="mb-1 flex items-center gap-2">
                            <p className="text-xs font-bold uppercase tracking-wide text-white/80">
                              Annual
                            </p>
                            <span className="rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {annualOff}% OFF
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-white/45 line-through tabular-nums">
                            {formatInr(plan.annual.retailInr)}/yr
                          </p>
                          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#f9b864]">
                            {formatInr(effectiveMo)}
                            <span className="ml-1 text-sm font-bold text-white/60">/mo</span>
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-white/65 tabular-nums">
                            Billed {formatInr(plan.annual.offerInr)}/yr
                          </p>
                          <p className="mt-1 text-[11px] font-semibold text-emerald-300">
                            Save {formatInr(saveVsMonthly)}/yr vs Monthly
                          </p>
                          <div className="mt-3">
                            <PricingCtaButton
                              variant="glow"
                              disabled={loadingPlan !== null}
                              onClick={() => choose(plan.id, 'annual')}
                            >
                              {loadingPlan === loadingKeyAnnual || loadingPlan === 'annual'
                                ? 'Please wait…'
                                : hideStarter
                                  ? `Upgrade · Annual`
                                  : `${plan.cta} · Annual`}
                            </PricingCtaButton>
                          </div>
                        </div>
                      </div>
                    }
                    featuresHeading={hideStarter ? 'Included:' : 'Everything in Starter, plus:'}
                    includedFeatures={plan.features}
                  />
                </div>
              );
            })}
          </div>
        </MerchantAuthMain>
      </section>

      <section className={`border-t border-[#e8dfd4]/80 bg-white ${comparePad}`}>
        <MerchantAuthMain>
          <h2 className="pricing-section-title text-2xl font-bold tracking-[-0.02em] text-[#0a1520]">
            Compare plans
          </h2>
          <p className="mt-1.5 text-sm font-medium text-[#5c4a3d]">
            Same paid entitlements on every paid plan — pick the visibility level that fits your budget.
          </p>

          <div className={`${isRegister ? 'mt-3' : 'mt-4'} overflow-x-auto rounded-2xl border border-[#e8dfd4]`}>
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="pricing-compare-head">
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.16em] text-white/80">
                    Feature
                  </th>
                  {showStarter ? (
                    <th className="px-3 py-3 text-center text-[11px] font-extrabold text-white">
                      {PRICING_PLANS.free.compareLabel}
                    </th>
                  ) : null}
                  {plans.map((plan) => (
                    <th key={plan.id} className="px-3 py-3 text-center text-[11px] font-extrabold text-white">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PLAN_COMPARE_ROWS.map((row, i) => (
                  <tr key={row.label} className={i % 2 === 0 ? 'bg-[#fffdf9]' : 'bg-white'}>
                    <td className="px-4 py-2.5 text-[12px] font-semibold text-[#0a1520]">{row.label}</td>
                    {showStarter ? (
                      <td className="px-3 py-2.5 text-center">
                        <div className="flex justify-center">
                          <CompareCell value={row.free} />
                        </div>
                      </td>
                    ) : null}
                    {plans.map((plan) => (
                      <td key={plan.id} className="px-3 py-2.5 text-center">
                        <div className="flex justify-center">
                          <CompareCell value={row.monthly} highlight={plan.id === 'pro'} />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </MerchantAuthMain>
      </section>
    </>
  );
}
