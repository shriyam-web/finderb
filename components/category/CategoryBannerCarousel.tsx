'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getCategorySponsoredBanners } from '@/app/actions/sponsorships';
import SponsoredTag from '@/components/business/SponsoredTag';
import { getBusinessProfilePath } from '@/lib/businessSlug';

type SponsoredBannerView = {
  id: string;
  imageUrl: string;
  businessId: string;
  businessName: string;
  businessSlug: string | null;
};

export default function CategoryBannerCarousel({ categoryKey }: { categoryKey: string }) {
  const router = useRouter();
  const [banners, setBanners] = useState<SponsoredBannerView[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setBanners([]);
    setIndex(0);
    const key = categoryKey.trim();
    if (!key) return;
    void getCategorySponsoredBanners(key).then((result) => {
      if (!cancelled && result.success) setBanners(result.banners.slice(0, 3));
    });
    return () => {
      cancelled = true;
    };
  }, [categoryKey]);

  useEffect(() => {
    if (banners.length < 2 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % banners.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [banners.length, paused]);

  if (!banners.length) return null;
  const banner = banners[index] ?? banners[0];

  const openBanner = () => {
    router.push(
      getBusinessProfilePath({
        id: banner.businessId,
        slug: banner.businessSlug,
        name: banner.businessName,
      })
    );
  };

  return (
    <section
      className="relative overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200/80"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Sponsored banners"
    >
      <button
        type="button"
        onClick={openBanner}
        className="relative block h-36 w-full sm:h-44"
        aria-label={`Sponsored banner for ${banner.businessName}`}
      >
        <img
          src={banner.imageUrl}
          alt=""
          className="h-full w-full object-cover"
        />
        <span className="absolute left-3 top-3">
          <SponsoredTag />
        </span>
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-3 pb-3 pt-8 text-left text-sm font-semibold text-white">
          {banner.businessName}
        </span>
      </button>
      {banners.length > 1 ? (
        <>
          <button
            type="button"
            className="absolute left-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm"
            aria-label="Previous banner"
            onClick={() => setIndex((current) => (current - 1 + banners.length) % banners.length)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm"
            aria-label="Next banner"
            onClick={() => setIndex((current) => (current + 1) % banners.length)}
          >
            <ChevronRight size={16} />
          </button>
          <div className="absolute bottom-2 right-3 flex gap-1.5">
            {banners.map((item, dot) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show banner ${dot + 1}`}
                onClick={() => setIndex(dot)}
                className={`h-1.5 rounded-full ${dot === index ? 'w-4 bg-white' : 'w-1.5 bg-white/70'}`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
