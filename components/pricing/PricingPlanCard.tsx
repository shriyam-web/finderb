import type { ReactNode } from 'react';
import Link from 'next/link';
import { Check, Lock, Minus } from 'lucide-react';
import { EARLY_BIRD_BADGE_LABEL } from '@/lib/pricing/growthPro';

export type PlanTone = 'free' | 'monthly' | 'annual';

export type PricingPlanCardProps = {
  tone: PlanTone;
  icon: ReactNode;
  name: string;
  tagline: string;
  price: ReactNode;
  priceNote?: ReactNode;
  badge?: ReactNode;
  discountPercent?: number;
  featuresHeading: string;
  includedFeatures: readonly string[];
  lockedFeatures?: readonly string[];
  cta?: ReactNode;
  highlighted?: boolean;
};

function LockedFeatureList({ features }: { features: readonly string[] }) {
  return (
    <div className="pricing-upgrade-block mt-5 overflow-hidden rounded-xl border border-[#e8dfd4] bg-[#faf8f5]/90">
      <div className="flex items-center gap-2 border-b border-[#e8dfd4] px-3.5 py-2.5">
        <Lock size={13} strokeWidth={2.25} className="shrink-0 text-[#153551]/70" />
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#153551]/80">
          Upgrade to unlock
        </p>
      </div>
      <ul className="divide-y divide-[#efe6db] px-3.5 py-1">
        {features.map((feature) => (
          <li key={feature} className="flex items-center justify-between gap-3 py-2">
            <span className="text-sm font-medium text-[#64748b]">{feature}</span>
            <span className="pricing-pro-chip shrink-0">Paid</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeatureIcon({ tone }: { tone: PlanTone }) {
  const isDark = tone === 'annual';

  return (
    <span
      className={`pricing-feature-check mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
        isDark ? 'pricing-feature-check-annual' : 'pricing-feature-check-light'
      }`}
    >
      <Check size={9} strokeWidth={3} className={isDark ? 'text-[#f9b864]' : 'text-[#153551]'} />
    </span>
  );
}

export function CurrentPlanBadge() {
  return (
    <span className="pricing-current-plan-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#047857]">
      <span className="pricing-live-dot" aria-hidden />
      Current Plan
    </span>
  );
}

export function PricingPlanCard({
  tone,
  icon,
  name,
  tagline,
  price,
  priceNote,
  badge,
  discountPercent,
  featuresHeading,
  includedFeatures,
  lockedFeatures = [],
  cta,
  highlighted = false,
}: PricingPlanCardProps) {
  const isAnnual = tone === 'annual';
  const isFree = tone === 'free';

  return (
    <article
      className={`pricing-plan-card pricing-plan-card-${tone} group relative flex h-full flex-col overflow-hidden rounded-2xl p-5 sm:p-6 ${
        highlighted ? 'pricing-plan-card-featured' : ''
      }`}
    >
      {highlighted ? (
        <span className="pricing-popular-ribbon pointer-events-none absolute left-1/2 top-0 z-[2] -translate-x-1/2 -translate-y-1/2">
          Most popular
        </span>
      ) : null}

      <div className="relative z-[1] flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div
            className={`pricing-plan-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isAnnual
                ? 'pricing-plan-icon-annual'
                : isFree
                  ? 'pricing-plan-icon-free'
                  : 'pricing-plan-icon-monthly'
            }`}
          >
            {icon}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {badge}
            {discountPercent != null && discountPercent > 0 ? (
              <span className="pricing-save-pill">{discountPercent}% off</span>
            ) : null}
          </div>
        </div>

        <div className="mt-4">
          <h2 className={`pricing-plan-title ${isAnnual ? 'pricing-plan-title-annual' : ''}`}>
            {name}
          </h2>
          <p className={`pricing-plan-tagline ${isAnnual ? 'pricing-plan-tagline-annual' : ''}`}>
            {tagline}
          </p>
        </div>

        <div className={`pricing-price-panel pricing-price-panel-${tone} mt-5`}>
          <div className="pricing-price-row">
            <div className="min-w-0 flex-1">{price}</div>
          </div>
          {priceNote ? <div className="mt-2">{priceNote}</div> : null}
        </div>

        <div className="mt-6 flex-1">
          <p className={`pricing-features-heading ${isAnnual ? 'pricing-features-heading-annual' : ''}`}>
            {featuresHeading}
          </p>
          <ul className="mt-3 space-y-2">
            {includedFeatures.map((feature) => (
              <li
                key={feature}
                className={`pricing-feature-row flex items-start gap-2.5 text-[13px] leading-snug ${
                  isAnnual ? 'pricing-plan-text-annual' : 'text-[#3d4f5f]'
                }`}
              >
                <FeatureIcon tone={tone} />
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          {lockedFeatures.length > 0 && <LockedFeatureList features={lockedFeatures} />}
        </div>

        {cta ? <div className="mt-6 pt-1">{cta}</div> : null}
      </div>
    </article>
  );
}

export function PricingCtaButton({
  href,
  onClick,
  variant = 'navy',
  disabled,
  children,
}: {
  href?: string;
  onClick?: () => void;
  variant?: 'gold' | 'navy' | 'outline' | 'ghost' | 'glow';
  disabled?: boolean;
  children: ReactNode;
}) {
  const className =
    variant === 'gold'
      ? 'pricing-cta-gold register-hero-cta-btn inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-bold text-[#153551] transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60'
      : variant === 'glow'
        ? 'pricing-cta-glow inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-bold text-[#153551] transition-all hover:brightness-[1.03] disabled:opacity-60'
        : variant === 'navy'
          ? 'pricing-cta-navy inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-bold text-white transition-all hover:brightness-110 disabled:opacity-60'
          : variant === 'outline'
            ? 'inline-flex w-full items-center justify-center rounded-xl border border-[#153551]/18 bg-white px-4 py-3 text-sm font-bold text-[#153551] transition-colors hover:border-[#153551]/35 hover:bg-[#faf8f5] disabled:opacity-60'
            : 'pricing-cta-ghost inline-flex w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-white/10 disabled:opacity-60';

  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>
      {children}
    </button>
  );
}

export function DiscountChip({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-block rounded-md px-2.5 py-1 text-xs font-extrabold tracking-wide ${
        dark ? 'bg-[#f9b864] text-[#153551]' : 'pricing-deal-chip'
      }`}
    >
      {children}
    </span>
  );
}

export function DiscountOffBadge({ percent }: { percent: number }) {
  const displayPercent = Number.isInteger(percent) ? String(percent) : percent.toFixed(2).replace(/\.?0+$/, '');

  return (
    <span className="pricing-save-pill" aria-label={`${displayPercent}% off`}>
      {displayPercent}% off
    </span>
  );
}

export function EarlyBirdAppliedBadge() {
  return (
    <span className="pricing-early-bird-badge inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.06em] text-[#153551]">
      <span className="pricing-live-dot pricing-live-dot-gold" aria-hidden />
      {EARLY_BIRD_BADGE_LABEL}
    </span>
  );
}

export function CompareCell({ value, highlight }: { value: boolean | string; highlight?: boolean }) {
  if (value === true) {
    return (
      <span
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
          highlight ? 'bg-[#fff4e6] ring-1 ring-[#f9b864]/50' : 'bg-[#f1f5f9] ring-1 ring-[#e2e8f0]'
        }`}
      >
        <Check size={13} strokeWidth={2.5} className={highlight ? 'text-[#c1621a]' : 'text-[#153551]'} />
      </span>
    );
  }
  if (value === false) {
    return <Minus size={16} className="text-[#cbd5e1]" strokeWidth={2.5} />;
  }
  return (
    <span className={`text-sm font-semibold ${highlight ? 'text-[#153551]' : 'text-[#475569]'}`}>
      {value}
    </span>
  );
}
