'use client';

import Image from 'next/image';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { plusJakarta } from '@/lib/fonts';

export type SiteSectionTab = 'finderb' | 'store';

const TAB_COUNT = 2;
const PAD = 14;
const INSET = 1;
const STROKE_WIDTH = 1;

function tabShape(width: number) {
  const mobile = width <= 767;
  return {
    join: mobile ? 9 : 10,
    topRadius: mobile ? 13 : 14,
  };
}

function tabFrame(width: number, height: number, index: number) {
  const { join, topRadius } = tabShape(width);
  const col = (width - PAD * 2) / TAB_COUNT;
  const left = PAD + index * col;
  const right = left + col;
  const top = INSET;
  const bottom = height - INSET;
  return { join, topRadius, left, right, top, bottom, height };
}

function activeTabFill(width: number, height: number, index: number) {
  const { join, topRadius, left, right, top, bottom } = tabFrame(width, height, index);
  return [
    `M ${left - join} ${height}`,
    `L ${left - join} ${bottom}`,
    `Q ${left} ${bottom} ${left} ${bottom - join}`,
    `L ${left} ${top + topRadius}`,
    `Q ${left} ${top} ${left + topRadius} ${top}`,
    `L ${right - topRadius} ${top}`,
    `Q ${right} ${top} ${right} ${top + topRadius}`,
    `L ${right} ${bottom - join}`,
    `Q ${right} ${bottom} ${right + join} ${bottom}`,
    `L ${right + join} ${height}`,
    'Z',
  ].join(' ');
}

function activeTabStroke(width: number, height: number, index: number) {
  const { join, topRadius, left, right, top, bottom } = tabFrame(width, height, index);
  return [
    `M ${INSET} ${bottom}`,
    `L ${left - join} ${bottom}`,
    `Q ${left} ${bottom} ${left} ${bottom - join}`,
    `L ${left} ${top + topRadius}`,
    `Q ${left} ${top} ${left + topRadius} ${top}`,
    `L ${right - topRadius} ${top}`,
    `Q ${right} ${top} ${right} ${top + topRadius}`,
    `L ${right} ${bottom - join}`,
    `Q ${right} ${bottom} ${right + join} ${bottom}`,
    `L ${width - INSET} ${bottom}`,
  ].join(' ');
}

export default function SiteSectionTabs({
  active,
  onChange,
}: {
  active: SiteSectionTab;
  onChange: (tab: SiteSectionTab) => void;
}) {
  const bandRef = useRef<HTMLDivElement>(null);
  const [bandBox, setBandBox] = useState({ w: 0, h: 0 });
  const [isDark, setIsDark] = useState(false);
  const activeIndex = active === 'store' ? 1 : 0;
  const showFinderBLabel = active !== 'finderb';

  useLayoutEffect(() => {
    const node = bandRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      const next = { w: Math.round(rect.width), h: Math.round(rect.height) };
      if (next.w > 0 && next.h > 0) {
        setBandBox((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
      }
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => observer?.disconnect();
  }, [active]);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      setIsDark(root.getAttribute('data-site-theme') === 'dark');
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['data-site-theme'] });
    return () => observer.disconnect();
  }, []);

  const stroke = isDark ? '#71717a' : '#9ca3af';
  const grayClip =
    bandBox.w > 0 && bandBox.h > 0
      ? `path(evenodd, 'M 0 0 L ${bandBox.w} 0 L ${bandBox.w} ${bandBox.h} L 0 ${bandBox.h} Z ${activeTabFill(bandBox.w, bandBox.h, activeIndex)}')`
      : undefined;

  return (
    <div className={`site-section-tabs ${plusJakarta.variable}`}>
      <div className="site-section-tabs-band" ref={bandRef}>
        <div
          className="site-section-tabs-gray"
          style={grayClip ? { clipPath: grayClip } : undefined}
          aria-hidden="true"
        />
        {bandBox.w > 0 && bandBox.h > 0 ? (
          <svg
            className="site-section-tabs-shape"
            width={bandBox.w}
            height={bandBox.h}
            viewBox={`0 0 ${bandBox.w} ${bandBox.h}`}
            aria-hidden="true"
          >
            <path
              d={activeTabStroke(bandBox.w, bandBox.h, activeIndex)}
              stroke={stroke}
              strokeWidth={STROKE_WIDTH}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="butt"
            />
          </svg>
        ) : null}
        <div className="site-section-tabs-row" role="tablist" aria-label="FinderB sections">
          <button
            type="button"
            role="tab"
            aria-selected={active === 'finderb'}
            aria-label="FinderB"
            className={`site-section-tab${active === 'finderb' ? ' is-active' : ''}`}
            onClick={() => onChange('finderb')}
          >
            {showFinderBLabel ? (
              <>
                <Image
                  src="/brands/finderb-logo.png"
                  alt=""
                  width={16}
                  height={16}
                  className="site-section-tab-icon"
                  unoptimized
                />
                <span>FinderB</span>
              </>
            ) : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={active === 'store'}
            className={`site-section-tab${active === 'store' ? ' is-active' : ''}`}
            onClick={() => onChange('store')}
          >
            <Image
              src="/brands/fb-mark-240.png"
              alt=""
              width={16}
              height={16}
              className="site-section-tab-icon"
              unoptimized
            />
            <span>Store</span>
          </button>
        </div>
      </div>
    </div>
  );
}
