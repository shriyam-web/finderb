'use client';

import Link from 'next/link';
import { ArrowRight, ChevronDown, Shield, TrendingUp, Users } from 'lucide-react';
import { MerchantAuthMain } from '@/components/business/MerchantAuthShell';
import { formatInr, PRICING_PLANS } from '@/lib/pricing/growthPro';
import {
  annualEffectiveMonthly,
  discountPercent,
  enabledPlansSorted,
} from '@/lib/pricing/catalog';
import { useSitePricing } from '@/components/SiteConfigProvider';

const HERO_POINTS = [
  { icon: Shield, label: 'No hidden fees' },
  { icon: TrendingUp, label: 'Upgrade when you need leads' },
] as const;

export default function PricingHero({ alreadyOnStarter = false }: { alreadyOnStarter?: boolean }) {
  const live = useSitePricing();
  const paidPlans = enabledPlansSorted(live.plans || []);
  const paidNames = paidPlans.map((plan) => plan.name);
  const paidNamesLabel =
    paidNames.length <= 1
      ? paidNames[0] || 'a paid plan'
      : `${paidNames.slice(0, -1).join(', ')}, or ${paidNames[paidNames.length - 1]}`;
  const heroStats = [
    { value: '500+', label: 'Local listings' },
    { value: '1K+', label: 'Monthly searches' },
    { value: `${live.annualDiscount}%`, label: 'Max savings' },
  ];
  const scrollToPlans = () => {
    document.getElementById('pricing-plans')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="pricing-hero relative overflow-hidden border-b border-[#e8dfd4]/90">
      <div className="register-hero-bg pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pricing-hero-grid pointer-events-none absolute inset-0 opacity-[0.35]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-[#f9b864]/25 blur-[120px]"
        aria-hidden
      />

      <MerchantAuthMain className="relative z-10 pb-5">
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
          {/* Copy */}
          <div className="max-w-xl lg:max-w-none">
            <h1 className="pricing-hero-title text-[2.35rem] font-bold leading-[1.1] tracking-[-0.03em] text-[#0a1520] sm:text-5xl lg:text-[3.4rem]">
              Simple pricing for businesses that want to{' '}
              <span className="register-hero-headline-accent">grow locally</span>
            </h1>
            <p className="mt-3 max-w-lg text-base leading-relaxed text-[#4a5568] sm:text-[1.05rem]">
              You&apos;re on <strong className="font-semibold text-[#0a1520]">Starter</strong>{' '}
              by default. Move to {paidNamesLabel} when you need leads, a verified badge, and
              priority placement in search.
            </p>

            <ul className="mt-4 flex flex-wrap gap-2">
              {HERO_POINTS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-2 rounded-full border border-[#e2e8f0] bg-white/90 px-3.5 py-2 text-sm font-medium text-[#334155] backdrop-blur-sm"
                >
                  <Icon size={15} className="shrink-0 text-[#153551]" strokeWidth={2} />
                  {label}
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              {alreadyOnStarter ? (
                <button
                  type="button"
                  onClick={scrollToPlans}
                  className="register-hero-cta-btn inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-bold text-[#153551]"
                >
                  Upgrade
                  <ArrowRight size={16} strokeWidth={2.5} />
                </button>
              ) : (
                <Link
                  href="/business/register"
                  className="register-hero-cta-btn inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-bold text-[#153551]"
                >
                  Start for free
                  <ArrowRight size={16} strokeWidth={2.5} />
                </Link>
              )}
              <button
                type="button"
                onClick={scrollToPlans}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d4dde8] bg-white/80 px-7 py-3.5 text-sm font-semibold text-[#153551] transition-colors hover:border-[#153551]/30 hover:bg-white"
              >
                Compare plans
                <ChevronDown size={16} strokeWidth={2.25} />
              </button>
            </div>

            <div className="mt-5 flex items-center gap-3 text-sm text-[#64748b]">
              <Users size={16} className="shrink-0 text-[#153551]" strokeWidth={2} />
              <span>
                Join <strong className="font-semibold text-[#0a1520]">500+</strong> local businesses
                already using FinderB
              </span>
            </div>
          </div>

          {/* Snapshot card — Starter + every enabled paid tier from site_config */}
          <div className="pricing-hero-card mx-auto w-full max-w-md lg:mx-0 lg:max-w-none">
            <div className="mb-5 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#0a1520]">Plan snapshot</p>
              <span className="rounded-full bg-[#fff4e6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#c1621a]">
                Early bird pricing
              </span>
            </div>

            <div className="space-y-0 divide-y divide-[#eef2f6]">
              <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
                <div>
                  <p className="font-semibold text-[#0a1520]">{PRICING_PLANS.free.name}</p>
                  <p className="mt-0.5 text-xs text-[#64748b]">Your current plan</p>
                </div>
                <p className="text-lg font-bold tabular-nums text-[#0a1520]">{formatInr(0)}</p>
              </div>

              {paidPlans.map((plan) => {
                const monthlyOff = discountPercent(plan.monthly.retailInr, plan.monthly.offerInr);
                const annualMo = annualEffectiveMonthly(plan.annual.offerInr);
                return (
                  <div key={plan.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0a1520]">{plan.name}</p>
                      <p className="mt-0.5 text-xs font-medium text-[#c1621a]">
                        {monthlyOff > 0 ? `${monthlyOff}% off MRP` : plan.badge}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-[#94a3b8]">
                        from {formatInr(annualMo)}/mo billed annually
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {monthlyOff > 0 ? (
                        <p className="text-xs text-[#94a3b8] line-through tabular-nums">
                          {formatInr(plan.monthly.retailInr)}
                        </p>
                      ) : null}
                      <p className="text-lg font-bold tabular-nums text-[#153551]">
                        {formatInr(plan.monthly.offerInr)}
                        <span className="text-sm font-medium text-[#64748b]">/mo</span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 border-t border-[#eef2f6] pt-4 text-xs leading-relaxed text-[#64748b]">
              All paid plans include leads, verified badge, priority search placement, and full
              analytics. Prices in INR · GST as applicable.
            </p>
          </div>
        </div>

        {/* Stats strip */}
        <div className="pricing-hero-stats mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[#e8dfd4] bg-[#e8dfd4] sm:grid-cols-3">
          {heroStats.map(({ value, label }) => (
            <div key={label} className="bg-white/95 px-4 py-3 text-center">
              <p className="text-2xl font-bold tabular-nums tracking-tight text-[#153551] sm:text-[1.65rem]">
                {value}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-[#64748b]">
                {label}
              </p>
            </div>
          ))}
        </div>
      </MerchantAuthMain>
    </section>
  );
}
