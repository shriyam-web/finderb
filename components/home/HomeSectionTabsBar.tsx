'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import SiteSectionTabs, { type SiteSectionTab } from '@/components/home/SiteSectionTabs';

function readActiveTab(): SiteSectionTab {
  if (typeof window === 'undefined') return 'finderb';
  return new URLSearchParams(window.location.search).get('tab') === 'store' ? 'store' : 'finderb';
}

export default function HomeSectionTabsBar() {
  const pathname = usePathname();
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const isHome = pathname === '/';
  const [active, setActive] = useState<SiteSectionTab>('finderb');

  useLayoutEffect(() => {
    if (!isHome) return;
    setActive(readActiveTab());
    const sync = () => setActive(readActiveTab());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [isHome]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!isHome) {
      root.removeAttribute('data-home-tabs');
      root.style.removeProperty('--home-tabs-height');
      return;
    }

    root.setAttribute('data-home-tabs', active);
    const node = wrapRef.current;
    const measure = () => {
      const height = Math.round(node?.getBoundingClientRect().height ?? 0);
      if (height > 0) root.style.setProperty('--home-tabs-height', `${height}px`);
    };
    const syncScroll = () => {
      if (window.scrollY > 20) root.setAttribute('data-home-tabs-scrolled', '');
      else root.removeAttribute('data-home-tabs-scrolled');
    };
    measure();
    syncScroll();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (node) observer?.observe(node);
    window.addEventListener('scroll', syncScroll, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', syncScroll);
      root.removeAttribute('data-home-tabs-scrolled');
    };
  }, [active, isHome]);

  useLayoutEffect(() => {
    return () => {
      const root = document.documentElement;
      root.removeAttribute('data-home-tabs');
      root.removeAttribute('data-home-tabs-scrolled');
      root.style.removeProperty('--home-tabs-height');
    };
  }, []);

  if (!isHome) return null;

  return (
    <div ref={wrapRef} className="site-section-tabs-fixed">
      <SiteSectionTabs
        active={active}
        onChange={(tab) => {
          setActive(tab);
          router.push(tab === 'store' ? '/?tab=store' : '/', { scroll: false });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
