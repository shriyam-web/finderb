import { Users } from 'lucide-react';
import { MerchantAuthMain } from '@/components/business/MerchantAuthShell';

export default function PricingHero() {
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
        <div className="w-full">
          <h1 className="pricing-hero-title text-[2.35rem] font-bold leading-[1.1] text-[#0a1520] sm:text-5xl lg:text-[3.4rem]">
            Plans built to help you{' '}
            <span className="register-hero-headline-accent">grow locally</span>
          </h1>
          <p className="mt-3 w-full text-base leading-relaxed text-[#4a5568] sm:text-[1.05rem]">
            You get a premium listing, verified badge, priority search, customer leads with contact
            details, analytics, unlimited photos, lead alerts, and direct chat. Choose Annual and save
            more than monthly.
          </p>

          <div className="mt-5 flex items-center gap-3 text-sm text-[#64748b]">
            <Users size={16} className="shrink-0 text-[#153551]" strokeWidth={2} />
            <span>
              Trusted by <strong className="font-semibold text-[#0a1520]">5000+</strong> local
              businesses on FinderB ·{' '}
              <strong className="font-semibold text-[#0a1520]">10K+</strong> searches every month
            </span>
          </div>
        </div>
      </MerchantAuthMain>
    </section>
  );
}
