'use client';

import { useEffect, useRef, useState } from 'react';

type PricingPlanModeTabsProps = {
  activeTab: 'plans' | 'compare';
  onSelect: (tab: 'plans' | 'compare') => void;
};

export default function PricingPlanModeTabs({ activeTab, onSelect }: PricingPlanModeTabsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const index = activeTab === 'compare' ? 1 : 0;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const next = {
        w: Math.round(el.clientWidth),
        h: Math.round(el.clientHeight),
      };
      if (next.w <= 0 || next.h <= 0) return;
      setBox((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="pricing-plan-tabs" role="tablist" aria-label="Pricing views">
      {box.w > 0 && box.h > 0 ? (
        <svg
          className="pricing-plan-tabs-shape"
          width={box.w}
          height={box.h}
          viewBox={`0 0 ${box.w} ${box.h}`}
          aria-hidden
        >
          <path d={activeTabFill(box.w, box.h, index)} className="pricing-plan-tabs-fill" />
          <path
            d={activeTabStroke(box.w, box.h, index)}
            className="pricing-plan-tabs-stroke"
            fill="none"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="butt"
          />
        </svg>
      ) : null}
      <div className="pricing-plan-tabs-row">
        <button
          type="button"
          role="tab"
          id="pricing-tab-plans"
          aria-selected={activeTab === 'plans'}
          aria-controls="pricing-panel-plans"
          className={`pricing-plan-tab ${activeTab === 'plans' ? 'is-active' : ''}`}
          onClick={() => onSelect('plans')}
        >
          Pricing plans
        </button>
        <button
          type="button"
          role="tab"
          id="pricing-tab-compare"
          aria-selected={activeTab === 'compare'}
          aria-controls="pricing-panel-compare"
          className={`pricing-plan-tab ${activeTab === 'compare' ? 'is-active' : ''}`}
          onClick={() => onSelect('compare')}
        >
          Compare plans
        </button>
      </div>
    </div>
  );
}

function tabFrame(width: number, height: number, index: number) {
  const pad = 14;
  const join = 12;
  const topRadius = 16;
  const inset = 1.25;
  const col = (width - pad * 2) / 2;
  const left = pad + index * col;
  const right = left + col;
  const top = inset;
  const bottom = height - inset;
  return { join, topRadius, left, right, top, bottom };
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
    `M ${1.25} ${bottom}`,
    `L ${left - join} ${bottom}`,
    `Q ${left} ${bottom} ${left} ${bottom - join}`,
    `L ${left} ${top + topRadius}`,
    `Q ${left} ${top} ${left + topRadius} ${top}`,
    `L ${right - topRadius} ${top}`,
    `Q ${right} ${top} ${right} ${top + topRadius}`,
    `L ${right} ${bottom - join}`,
    `Q ${right} ${bottom} ${right + join} ${bottom}`,
    `L ${width - 1.25} ${bottom}`,
  ].join(' ');
}
