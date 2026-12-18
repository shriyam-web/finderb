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
  type PricingPlanDefinition,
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

function PaidBillingBlock({
  plan,
  loadingPlan,
  dark,
  onChoose,
}: {
  plan: PricingPlanDefinition;
  loadingPlan: string | null;
  dark?: boolean;
  onChoose: (plan: PaidPlanId, billing: BillingCycle) => void;
}) {
  const monthlyOff = discountPercent(plan.monthly.retailInr, plan.monthly.offerInr);
  const annualOff = discountPercent(plan.annual.retailInr, plan.annual.offerInr);
  const effectiveMo = annualEffectiveMonthly(plan.annual.offerInr);
  const saveVsMonthly = annualSavingsVsMonthly(plan.monthly.offerInr, plan.annual.offerInr);
  const loadingKeyMonthly = `${plan.id}:monthly`;
  const loadingKeyAnnual = `${plan.id}:annual`;

  return (
    <div className={`pricing-billing-stack ${dark ? 'pricing-billing-stack-dark' : ''}`}>
      <div className="pricing-billing-option">
        <div className="flex items-center justify-between gap-2">
          <p className="pricing-billing-label">Pay monthly</p>
          {monthlyOff > 0 ? <span className="pricing-save-pill-soft">{monthlyOff}% off</span> : null}
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <p className="pricing-price pricing-billing-amount text-[1.9rem] font-extrabold leading-none tracking-tight tabular-nums">
            {formatInr(plan.monthly.offerInr)}
          </p>
          <span className="pricing-billing-unit text-sm font-semibold">/mo</span>
        </div>
        {monthlyOff > 0 ? (
          <p className="pricing-billing-mrp mt-1 text-xs font-medium line-through tabular-nums">
            MRP {formatInr(plan.monthly.retailInr)}/mo
          </p>
        ) : (
          <p className="pricing-billing-note mt-1 text-xs font-medium">Billed every month</p>
        )}
        <div className="mt-3.5">
          <PricingCtaButton
            variant={dark ? 'ghost' : 'outline'}
            disabled={loadingPlan !== null}
            onClick={() => onChoose(plan.id, 'monthly')}
          >
            {loadingPlan === loadingKeyMonthly || loadingPlan === 'monthly'
              ? 'Please wait…'
              : 'Choose Monthly'}
          </PricingCtaButton>
        </div>
      </div>

      <div className="pricing-billing-option pricing-billing-option-annual">
        <div className="flex items-center justify-between gap-2">
          <p className="pricing-billing-label pricing-billing-label-emphasis">Pay yearly</p>
          {annualOff > 0 ? <span className="pricing-save-pill">{annualOff}% off</span> : null}
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <p className="pricing-price pricing-billing-amount text-[1.9rem] font-extrabold leading-none tracking-tight tabular-nums">
            {formatInr(effectiveMo)}
          </p>
          <span className="pricing-billing-unit text-sm font-semibold">/mo</span>
        </div>
        <p className="pricing-billing-note mt-1 text-xs font-medium tabular-nums">
          One payment of {formatInr(plan.annual.offerInr)}/year
        </p>
        {saveVsMonthly > 0 ? (
          <p className="pricing-billing-save mt-1 text-[11px] font-semibold">
            Save {formatInr(saveVsMonthly)} vs paying monthly
          </p>
        ) : null}
        <div className="mt-3.5">
          <PricingCtaButton
            variant="glow"
            disabled={loadingPlan !== null}
            onClick={() => onChoose(plan.id, 'annual')}
          >
            {loadingPlan === loadingKeyAnnual || loadingPlan === 'annual'
              ? 'Please wait…'
              : 'Choose Annual'}
          </PricingCtaButton>
        </div>
      </div>
    </div>
  );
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
  const sectionPad = isRegister ? 'pt-4 pb-3 sm:pt-5 sm:pb-4' : 'py-5 sm:py-7';
  const headerMb = isRegister ? 'mb-3' : 'mb-5';
  const comparePad = isRegister ? 'pt-3 pb-4 sm:pt-4 sm:pb-5' : 'py-5 sm:py-7';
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
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#f7f4ef] via-[#faf8f5] to-[#fffdf9]"
          aria-hidden
        />
        <MerchantAuthMain className="relative z-10">
          <div className={`${headerMb} space-y-4`}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="pricing-section-title text-2xl font-bold tracking-[-0.03em] text-[#0a1520] sm:text-[1.85rem]">
                  {isRegister ? 'Choose how you want to grow' : 'Pick your plan'}
                </h2>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#6b5b4e]">
                  Every paid plan unlocks the same tools — leads, verified badge, priority search, and
                  analytics. Pick a plan, then tap <strong className="font-semibold text-[#0a1520]">Choose Monthly</strong> or{' '}
                  <strong className="font-semibold text-[#0a1520]">Choose Annual</strong>.
                </p>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a89888]">
                INR · GST extra
              </p>
            </div>

            {!isRegister ? (
              <ol className="pricing-flow-steps grid gap-2 sm:grid-cols-3">
                <li>
                  <span className="pricing-flow-step-num">1</span>
                  <span>Pick Growth, Pro, or Priority Plus</span>
                </li>
                <li>
                  <span className="pricing-flow-step-num">2</span>
                  <span>Choose Monthly or Choose Annual</span>
                </li>
                <li>
                  <span className="pricing-flow-step-num">3</span>
                  <span>Pay securely and go live</span>
                </li>
              </ol>
            ) : null}
          </div>

          <div className={`pricing-plans-grid grid grid-cols-1 ${gridCols} items-stretch gap-4 lg:gap-5`}>
            {showStarter ? (
              <PricingPlanCard
                tone="free"
                badge={isRegister ? <EarlyBirdAppliedBadge /> : <CurrentPlanBadge />}
                icon={<PricingPlanIcon tone="free" />}
                name={PRICING_PLANS.free.name}
                tagline={PRICING_PLANS.free.tagline}
                price={
                  <p className="pricing-price text-[2.5rem] font-extrabold leading-none tracking-tight text-[#0a1520] tabular-nums">
                    {formatInr(0)}
                  </p>
                }
                featuresHeading="Included on Starter"
                includedFeatures={FREE_LISTING_INCLUDED}
                lockedFeatures={FREE_LISTING_LOCKED}
                cta={
                  isRegister ? (
                    <PricingCtaButton variant="outline" onClick={onChooseFree}>
                      Continue free
                    </PricingCtaButton>
                  ) : undefined
                }
              />
            ) : null}

            {plans.map((plan) => {
              const popular = plan.id === 'pro';
              const premiumDark = plan.id === 'priority_plus';
              const tone = premiumDark ? 'annual' : 'monthly';
              return (
                <div key={plan.id} className={popular ? 'pricing-plan-spotlight' : undefined}>
                  <PricingPlanCard
                    tone={tone}
                    highlighted={popular}
                    badge={
                      <span
                        className={
                          premiumDark
                            ? 'pricing-tier-badge pricing-tier-badge-dark'
                            : 'pricing-tier-badge'
                        }
                      >
                        {plan.badge}
                      </span>
                    }
                    icon={<PricingPlanIcon tone={tone} planId={plan.id} />}
                    name={plan.name}
                    tagline={plan.tagline}
                    price={
                      <PaidBillingBlock
                        plan={plan}
                        loadingPlan={loadingPlan}
                        dark={premiumDark}
                        onChoose={choose}
                      />
                    }
                    featuresHeading="What you get"
                    includedFeatures={plan.features}
                  />
                </div>
              );
            })}
          </div>

          <p className="mt-5 text-center text-xs leading-relaxed text-[#8a7a6c] sm:text-sm">
            Annual is one yearly payment. Monthly renews each month — you can cancel auto-debit anytime
            from Subscription settings.
          </p>
        </MerchantAuthMain>
      </section>

      <section className={`border-t border-[#e8dfd4]/80 bg-white ${comparePad}`}>
        <MerchantAuthMain>
          <h2 className="pricing-section-title text-2xl font-bold tracking-[-0.03em] text-[#0a1520]">
            Compare what&apos;s included
          </h2>
          <p className="mt-1.5 text-sm font-medium text-[#6b5b4e]">
            Paid plans share the same features — the difference is price and how you prefer to pay.
          </p>

          <div
            className={`${isRegister ? 'mt-3' : 'mt-5'} overflow-x-auto rounded-2xl border border-[#e8dfd4] shadow-[0_18px_50px_-34px_rgba(15,39,59,0.25)]`}
          >
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="pricing-compare-head">
                  <th className="px-4 py-3.5 text-left text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">
                    Feature
                  </th>
                  {showStarter ? (
                    <th className="px-3 py-3.5 text-center text-[11px] font-extrabold text-white">
                      {PRICING_PLANS.free.compareLabel}
                    </th>
                  ) : null}
                  {plans.map((plan) => (
                    <th
                      key={plan.id}
                      className="px-3 py-3.5 text-center text-[11px] font-extrabold text-white"
                    >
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
