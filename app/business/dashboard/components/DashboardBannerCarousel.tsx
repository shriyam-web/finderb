'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi2';

export type DashboardBanner = { id: string; label: string; node: ReactNode };

const ROTATE_MS = 7000;

export default function DashboardBannerCarousel({ banners }: { banners: DashboardBanner[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners.length;
  const active = count ? index % count : 0;

  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  const go = (next: number) => setIndex(((next % count) + count) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Account alerts"
      className="mb-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Stack every slide in one grid cell so height stays uniform across rotates. */}
      <div className="grid">
        {banners.map((banner, i) => {
          const isActive = i === active;
          return (
            <div
              key={banner.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}: ${banner.label}`}
              aria-hidden={!isActive}
              className={`col-start-1 row-start-1 ${
                isActive ? 'relative z-10' : 'invisible pointer-events-none z-0'
              }`}
            >
              {banner.node}
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-xs tracking-normal text-zinc-500">
            Alert {active + 1} of {count}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(active - 1)}
              aria-label="Previous alert"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
            >
              <HiOutlineChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-1.5 px-1">
              {banners.map((banner, i) => (
                <button
                  key={banner.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Show alert ${i + 1}: ${banner.label}`}
                  aria-current={i === active ? 'true' : undefined}
                  className={`h-1.5 rounded-full transition-all ${
                    i === active ? 'w-5 bg-zinc-800' : 'w-1.5 bg-zinc-300 hover:bg-zinc-400'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => go(active + 1)}
              aria-label="Next alert"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
            >
              <HiOutlineChevronRight size={16} />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
