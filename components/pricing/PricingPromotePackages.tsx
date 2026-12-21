'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check } from 'lucide-react';
import { MerchantAuthMain } from '@/components/business/MerchantAuthShell';
import { formatInr } from '@/lib/pricing/growthPro';
import {
  PUBLIC_PROMOTION_PACKAGES,
  type PublicPromotionPackage,
} from '@/lib/promotions/publicCatalog';
import { useSiteConfig } from '@/components/SiteConfigProvider';
import PromoteHeroArt from '@/components/pricing/PromoteHeroArt';
import PromotePlatformLogos from '@/components/pricing/PromotePlatformLogos';

function packagePitch(item: PublicPromotionPackage) {
  const key = `${item.id} ${item.name}`.toLowerCase();
  if (key.includes('mega')) return 'District-wide reach for two weeks.';
  if (key.includes('growth')) return 'City coverage for ten days.';
  return 'A short local burst around the shop.';
}

export default function PricingPromotePackages() {
  const searchParams = useSearchParams();
  const businessId = searchParams.get('businessId');
  const promoteOn = useSiteConfig().features.promoteBusinessOnline;
  const [packages, setPackages] = useState<PublicPromotionPackage[]>(PUBLIC_PROMOTION_PACKAGES);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/promotions/packages', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled || !Array.isArray(data?.packages) || data.packages.length === 0) return;
        setPackages(data.packages);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const ctaHref = businessId
    ? '/business/promote'
    : `/business/login?next=${encodeURIComponent('/business/promote')}`;

  return (
    <section id="promote-pricing" className="pricing-promote-section">
      <MerchantAuthMain>
        <div className="pricing-promote-hero">
          <div className="pricing-promote-hero-copy">
            <h2 className="pricing-section-title pricing-promote-title">
              Advertise your business with FinderB
            </h2>
            <p className="pricing-promote-lead">
              Meta and Google Ads on Facebook, Instagram, Google and YouTube. Pick a package, send
              one video, and FinderB runs the campaign.
            </p>
            <PromotePlatformLogos />
          </div>
          <PromoteHeroArt />
        </div>

        <div className="pricing-promote-grid">
          {packages.map((item) => (
            <article
              key={item.id}
              className={`pricing-promote-card ${item.popular ? 'is-popular' : ''}`}
            >
              <div className="pricing-promote-card-top">
                <h3>{item.name}</h3>
                {item.popular ? <span className="pricing-promote-popular">Popular</span> : null}
              </div>
              <p className="pricing-promote-pitch">{packagePitch(item)}</p>
              <div className="pricing-promote-price">
                <p>{formatInr(item.priceInr)}</p>
                {item.referenceInr > item.priceInr ? (
                  <span>{formatInr(item.referenceInr)}</span>
                ) : null}
              </div>
              {item.discountPercent > 0 ? (
                <p className="pricing-promote-off">{item.discountPercent}% off launch price</p>
              ) : null}
              <ul>
                {[
                  `${item.durationDays} days of ads`,
                  item.coverage,
                  `About ${item.reach}`,
                  item.views,
                  item.visits,
                ].map((line) => (
                  <li key={line}>
                    <Check size={15} strokeWidth={2.5} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              {promoteOn ? (
                <Link href={ctaHref} className="pricing-promote-cta">
                  Continue with {item.name}
                </Link>
              ) : (
                <p className="pricing-promote-soon">Campaigns open soon.</p>
              )}
            </article>
          ))}
        </div>

        <p className="pricing-promote-note">
          Reach, views, and visits are estimates — not guaranteed results.
        </p>
      </MerchantAuthMain>
    </section>
  );
}
