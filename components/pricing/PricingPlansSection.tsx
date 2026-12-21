'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import {
  CompareCell,
  CurrentPlanBadge,
  EarlyBirdAppliedBadge,
  PricingCtaButton,
  PricingPlanCard,
} from '@/components/pricing/PricingPlanCard';
import { PricingPlanIcon } from '@/components/pricing/PricingPlanIcon';
import PricingPlanModeTabs from '@/components/pricing/PricingPlanModeTabs';
import PricingPromotePackages from '@/components/pricing/PricingPromotePackages';
import { MerchantAuthMain } from '@/components/business/MerchantAuthShell';
import {
  comparePlanValue,
  formatInr,
  FREE_LISTING_INCLUDED,
  FREE_LISTING_LOCKED,
  PLAN_COMPARE_ROWS,
  PRICING_PLANS,
  planWhatYouGet,
} from '@/lib/pricing/growthPro';
import {
  annualEffectiveMonthly,
  annualSavingsVsMonthly,
  discountPercent,
  enabledPlansSorted,
  formatPlanPriceLabel,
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
  const [billing, setBilling] = useState<BillingCycle>('annual');
  const monthlyOff = discountPercent(plan.monthly.retailInr, plan.monthly.offerInr);
  const annualOff = discountPercent(plan.annual.retailInr, plan.annual.offerInr);
  const effectiveMo = annualEffectiveMonthly(plan.annual.offerInr);
  const monthlyYearCost = plan.monthly.offerInr * 12;
  const annualMissedSavings = annualSavingsVsMonthly(plan.monthly.offerInr, plan.annual.offerInr);
  const payableAmount = billing === 'annual' ? plan.annual.offerInr : plan.monthly.offerInr;
  const loadingKey = `${plan.id}:${billing}`;
  const groupName = `billing-${plan.id}`;
  const annualBadgeClass = annualOff >= 70 ? 'pricing-save-pill-green' : 'pricing-save-pill';

  return (
    <div className={`pricing-billing-stack ${dark ? 'pricing-billing-stack-dark' : ''}`}>
      <div className="pricing-billing-radios" role="radiogroup" aria-label={`${plan.name} billing`}>
        <label className={`pricing-billing-radio ${billing === 'monthly' ? 'is-selected' : ''}`}>
          <input
            type="radio"
            name={groupName}
            value="monthly"
            checked={billing === 'monthly'}
            onChange={() => setBilling('monthly')}
          />
          <span className="pricing-billing-radio-body">
            <span className="pricing-billing-radio-title">
              {plan.name} Monthly
              {monthlyOff > 0 ? <span className="pricing-save-pill-white">{monthlyOff}% off</span> : null}
            </span>
            <span className="pricing-billing-radio-price">
              {formatInr(plan.monthly.offerInr)}
              <span>/month</span>
            </span>
            <span className="pricing-billing-radio-cost">
              Costs: {formatInr(monthlyYearCost)}/year
            </span>
          </span>
        </label>

        <label className={`pricing-billing-radio ${billing === 'annual' ? 'is-selected' : ''}`}>
          <input
            type="radio"
            name={groupName}
            value="annual"
            checked={billing === 'annual'}
            onChange={() => setBilling('annual')}
          />
          <span className="pricing-billing-radio-body">
            <span className="pricing-billing-radio-title">
              {plan.name} Annual
              {annualOff > 0 ? <span className={annualBadgeClass}>{annualOff}% off</span> : null}
            </span>
            <span className="pricing-billing-radio-price">
              {formatInr(effectiveMo)}
              <span>/month</span>
            </span>
            <span className="pricing-billing-radio-cost">
              Costs: {formatInr(plan.annual.offerInr)}/year
            </span>
            <span className="pricing-extra-saving">Extra Saving</span>
          </span>
        </label>
      </div>

      <PricingCtaButton
        variant="glow"
        disabled={loadingPlan !== null}
        onClick={() => onChoose(plan.id, billing)}
      >
        {loadingPlan === loadingKey || loadingPlan === billing
          ? 'Please wait…'
          : `Choose ${plan.name} ${billing === 'annual' ? 'Annual' : 'Monthly'} · ${formatPlanPriceLabel(payableAmount, billing)}`}
      </PricingCtaButton>
      {billing === 'monthly' && annualMissedSavings > 0 ? (
        <p className="pricing-monthly-miss">
          Switch to Annual and get{' '}
          <span className="pricing-extra-saving">Extra Saving</span>
          {' '}of {formatInr(annualMissedSavings)} this year.
        </p>
      ) : null}
      {billing === 'annual' && annualMissedSavings > 0 ? (
        <p className="pricing-annual-save">
          <span className="pricing-annual-save-tick" aria-hidden>
            <Check size={10} strokeWidth={3} />
          </span>
          <span>
            You&apos;re saving {formatInr(annualMissedSavings)} with{' '}
            <span className="pricing-extra-saving">Extra Saving</span>
          </span>
        </p>
      ) : null}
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

  const tabbed = !isRegister;
  const [activeTab, setActiveTab] = useState<'plans' | 'compare'>('plans');

  useEffect(() => {
    if (!tabbed) return;
    const syncTab = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'compare-plans') setActiveTab('compare');
      else if (hash === 'pricing-plans' || hash === sectionId) setActiveTab('plans');
    };
    syncTab();
    window.addEventListener('hashchange', syncTab);
    return () => {
      window.removeEventListener('hashchange', syncTab);
    };
  }, [tabbed]);

  const selectTab = (tab: 'plans' | 'compare') => {
    setActiveTab(tab);
    const nextHash = tab === 'compare' ? '#compare-plans' : `#${sectionId}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  };

  const canChoose = Boolean(onChoosePlan || onChoosePro);
  const compareTable = (
    <div className={`pricing-compare-wrap overflow-hidden rounded-2xl bg-white ${isRegister ? 'mt-3' : 'mt-0'}`}>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="pricing-compare-head align-top">
            <th className="px-2.5 py-3 text-left text-[10px] font-bold uppercase text-white/75 sm:px-4 sm:text-[11px]">
              Annual
            </th>
            {showStarter ? (
              <th className="px-1.5 py-3 text-center text-[10px] font-extrabold text-white sm:px-3 sm:text-[11px]">
                {PRICING_PLANS.free.compareLabel}
              </th>
            ) : null}
            {plans.map((plan) => {
              const annualMo = annualEffectiveMonthly(plan.annual.offerInr);
              const popular = plan.id === 'pro';
              const loadingAnnual = loadingPlan === `${plan.id}:annual` || loadingPlan === 'annual';
              return (
                <th
                  key={plan.id}
                  className={`px-1.5 py-3 text-center sm:px-3 ${popular ? 'pricing-compare-popular' : ''}`}
                >
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-extrabold leading-tight text-white sm:text-sm">
                      {plan.name}
                    </span>
                    <p className="whitespace-nowrap text-[12px] font-extrabold leading-none tabular-nums text-white sm:text-xl">
                      {formatInr(annualMo)}
                      <span className="text-[9px] font-semibold text-white/70 sm:text-xs">/mo</span>
                    </p>
                    <p className="whitespace-nowrap text-[9px] font-medium text-white/65 sm:text-[10px]">
                      {formatInr(plan.annual.offerInr)}/yr
                    </p>
                    {canChoose ? (
                      <button
                        type="button"
                        disabled={loadingPlan !== null}
                        onClick={() => choose(plan.id, 'annual')}
                        className="mt-0.5 w-full rounded-lg bg-[#f9b864] px-1 py-1.5 text-[9px] font-bold leading-tight text-[#153551] disabled:opacity-60 sm:px-3 sm:text-xs"
                      >
                        {loadingAnnual ? 'Please wait…' : 'Choose Annual'}
                      </button>
                    ) : null}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {PLAN_COMPARE_ROWS.map((row, i) => (
            <tr key={row.label} className={i % 2 === 0 ? 'bg-[#fffdf9]' : 'bg-white'}>
              <td className="px-2.5 py-2.5 text-[11px] font-semibold text-[#0a1520] sm:px-4 sm:text-[12px]">
                {row.label}
              </td>
              {showStarter ? (
                <td className="px-1.5 py-2.5 text-center sm:px-3">
                  <div className="flex justify-center">
                    <CompareCell value={row.free} />
                  </div>
                </td>
              ) : null}
              {plans.map((plan) => (
                <td
                  key={plan.id}
                  className={`px-1.5 py-2.5 text-center sm:px-3 ${plan.id === 'pro' ? 'pricing-compare-annual-col' : ''}`}
                >
                  <div className="flex justify-center">
                    <CompareCell value={comparePlanValue(row, plan.id)} highlight={plan.id === 'pro'} />
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <section
        id={sectionId}
        className={`relative scroll-mt-24 ${tabbed ? 'pb-5 sm:pb-7' : sectionPad}`}
      >
        <div
          className="pricing-plans-wash pointer-events-none absolute inset-0 bg-gradient-to-b from-[#f7f4ef] via-[#faf8f5] to-[#fffdf9]"
          aria-hidden
        />
        {tabbed ? (
          <div className="relative z-10">
            <PricingPlanModeTabs activeTab={activeTab} onSelect={selectTab} />
          </div>
        ) : null}
        <MerchantAuthMain className="relative z-10">
          <div className={tabbed ? 'pt-5 sm:pt-7' : undefined}>
          {tabbed && activeTab === 'compare' ? (
            <div id="pricing-panel-compare" role="tabpanel" aria-labelledby="pricing-tab-compare">
              <div className={`${headerMb} w-full`}>
                <h2 className="pricing-section-title text-2xl font-bold text-[#0a1520] sm:text-[1.85rem]">
                  Compare plans
                </h2>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#6b5b4e]">
                  Annual Growth, Pro, and Priority Plus, side by side.
                </p>
              </div>
              {compareTable}
            </div>
          ) : (
          <div
            id="pricing-panel-plans"
            role={tabbed ? 'tabpanel' : undefined}
            aria-labelledby={tabbed ? 'pricing-tab-plans' : undefined}
          >
          <div className={headerMb}>
            <h2 className="pricing-section-title text-2xl font-bold text-[#0a1520] sm:text-[1.85rem]">
              {isRegister ? 'Choose how you want to grow' : 'Pick your plan'}
            </h2>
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
                  <p className="pricing-price text-[2.5rem] font-extrabold leading-none text-[#0a1520] tabular-nums">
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
                    includedFeatures={[]}
                    planBenefits={planWhatYouGet(plan.id)}
                  />
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-center text-xs leading-relaxed text-[#8a7a6c] sm:text-sm">
            You can cancel auto-debit anytime · Prices are exclusive of the GST
          </p>
          </div>
          )}
          </div>
        </MerchantAuthMain>
      </section>

      {tabbed ? (
        <PricingPromotePackages />
      ) : (
        <section className={`border-t border-[#e8dfd4]/80 bg-white ${comparePad}`}>
          <MerchantAuthMain>
            <h2 className="pricing-section-title text-2xl font-bold text-[#0a1520]">
              Compare what&apos;s included
            </h2>
            <p className="mt-1.5 text-sm font-medium text-[#6b5b4e]">
              Annual Growth, Pro, and Priority Plus, side by side.
            </p>
            <div className="mt-3">{compareTable}</div>
          </MerchantAuthMain>
        </section>
      )}
    </>
  );
}
