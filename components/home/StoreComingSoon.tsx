'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { isNewYearHeroActive } from '@/lib/newYearHero';

export default function StoreComingSoon() {
  const [newYearHero, setNewYearHero] = useState(() => isNewYearHeroActive());

  useEffect(() => {
    const sync = () => setNewYearHero(isNewYearHeroActive());
    sync();
    const timer = window.setInterval(sync, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      className={`store-hero store-coming-soon${newYearHero ? ' store-hero--ny' : ''}`}
      aria-labelledby="store-coming-soon-title"
    >
      <Image
        src="/brands/fb-mark-240.png"
        alt="FB Store"
        width={72}
        height={72}
        className="store-coming-soon-logo"
        unoptimized
      />
      <h1 id="store-coming-soon-title">Store</h1>
      <p>This feature will roll out soon.</p>
    </section>
  );
}
