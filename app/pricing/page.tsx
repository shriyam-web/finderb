'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import PricingHero from '@/components/pricing/PricingHero';
import PricingPlansSection from '@/components/pricing/PricingPlansSection';
import { MerchantAuthMain } from '@/components/business/MerchantAuthShell';

function merchantPaymentUrl(
  businessId: string,
  billing: 'monthly' | 'annual',
  plan: string,
) {
  return `/business/payment/${encodeURIComponent(businessId)}?plan=${encodeURIComponent(plan)}&billing=${billing}&checkout=1`;
}

function PricingPageContent() {
  const searchParams = useSearchParams();
  const businessId = searchParams.get('businessId');
  const isRechargeFlow = Boolean(businessId);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const openPlans = (tab: 'plans' | 'compare') => {
    const nextHash = tab === 'compare' ? '#compare-plans' : '#pricing-plans';
    if (window.location.hash === nextHash) {
      window.dispatchEvent(new Event('hashchange'));
    } else {
      window.location.hash = nextHash;
    }
    document.getElementById('pricing-plans')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
          <h2 className="pricing-section-title text-2xl font-bold text-white sm:text-4xl">
            Ready to unlock leads?
          </h2>
          <div className="pricing-close-actions mt-5">
            <button
              type="button"
              onClick={() => openPlans('plans')}
              className="pricing-close-btn pricing-close-btn-primary register-hero-cta-btn"
            >
              Explore Plans
            </button>
            <button
              type="button"
              onClick={() => openPlans('compare')}
              className="pricing-close-btn pricing-close-btn-secondary"
            >
              Compare Plans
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
