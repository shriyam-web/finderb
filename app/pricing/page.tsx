'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import PricingHero from '@/components/pricing/PricingHero';
import PricingPlansSection from '@/components/pricing/PricingPlansSection';
import { MerchantAuthMain } from '@/components/business/MerchantAuthShell';
import { formatInr } from '@/lib/pricing/growthPro';
import { useSitePricing } from '@/components/SiteConfigProvider';

function merchantPaymentUrl(
  businessId: string,
  billing: 'monthly' | 'annual',
  plan: string,
) {
  return `/business/payment/${encodeURIComponent(businessId)}?plan=${encodeURIComponent(plan)}&billing=${billing}&checkout=1`;
}

function PricingPageContent() {
  const live = useSitePricing();
  const searchParams = useSearchParams();
  const businessId = searchParams.get('businessId');
  const isRechargeFlow = Boolean(businessId);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const handlePayment = (plan: string, billing: 'monthly' | 'annual') => {
    setLoadingPlan(`${plan}:${billing}`);
    setTimeout(() => {
      setLoadingPlan(null);
      if (businessId) {
        window.location.href = merchantPaymentUrl(businessId, billing, plan);
        return;
      }
      window.location.href = `/business/register?plan=${encodeURIComponent(plan)}&billing=${billing}`;
    }, 1000);
  };

  return (
    <div className="pricing-page min-h-screen">
      {loadingPlan && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#faf8f5]/95 backdrop-blur-sm">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-[#f9b864] border-t-[#153551]" />
        </div>
      )}

      {isRechargeFlow && (
        <div className="pricing-recharge-strip border-b border-[#e8dfd4]/80 bg-[#fff9ed]">
          <MerchantAuthMain className="py-3">
            <p className="text-center text-sm font-semibold text-[#153551]">
              Choose a plan to unlock lead contacts and priority placement.
            </p>
          </MerchantAuthMain>
        </div>
      )}

      <PricingHero />

      <PricingPlansSection
        mode="pricing"
        loadingPlan={loadingPlan}
        onChoosePlan={handlePayment}
        hideStarter
      />

      {/* Closing CTA */}
      <section className="pricing-close-cta py-6 sm:py-7">
        <MerchantAuthMain className="text-center">
          <h2 className="pricing-section-title text-2xl font-bold tracking-[-0.02em] text-white sm:text-4xl">
            Ready to unlock leads?
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-white/75 sm:text-base">
            Start from{' '}
            <span className="font-bold text-[#f9b864]">{formatInr(live.growthMonthly)}/mo</span>{' '}
            monthly, or from{' '}
            <span className="font-bold text-[#f9b864]">{formatInr(live.annualPerMonth)}/mo</span>{' '}
            when you Choose Annual.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => handlePayment('pro', 'annual')}
              disabled={loadingPlan !== null}
              className="register-hero-cta-btn inline-flex items-center gap-2 px-8 py-4 text-sm font-bold text-[#153551] disabled:opacity-60"
            >
              Choose Annual · Pro
              <ArrowRight size={16} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={() => handlePayment('growth', 'monthly')}
              disabled={loadingPlan !== null}
              className="inline-flex items-center justify-center rounded-xl border-2 border-white/25 px-8 py-4 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-60"
            >
              Choose Monthly · Growth
            </button>
          </div>
        </MerchantAuthMain>
      </section>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#faf8f5]">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-[#f9b864] border-t-[#153551]" />
        </div>
      }
    >
      <PricingPageContent />
    </Suspense>
  );
}
