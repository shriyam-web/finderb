'use client';

import {
  HiOutlineArrowTrendingUp,
  HiOutlineEye,
  HiOutlineUsers,
} from 'react-icons/hi2';

type Kpi = {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaUp: boolean;
  context: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
};

type DashboardKpiRowProps = {
  kpis: Kpi[];
};

export type DashboardRatingStats = {
  rating: number | null;
  reviewCount: number;
};

function formatCount(value: number): string {
  return value.toLocaleString('en-IN');
}

/** Performance metrics only — shown once on Overview. */
export default function DashboardKpiRow({ kpis }: DashboardKpiRowProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      {kpis.map((kpi) => (
        <div
          key={kpi.id}
          className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium tracking-normal text-zinc-500">{kpi.label}</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
              <kpi.icon size={16} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums tracking-normal text-zinc-900">
            {kpi.value}
          </p>
          <p className="mt-1 text-sm tracking-normal text-zinc-500">{kpi.context}</p>
          {kpi.delta && kpi.delta !== '—' ? (
            <p className="mt-2 text-xs tracking-normal text-zinc-400">{kpi.delta}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function buildDefaultKpis(
  leadCount: number,
  profileViews: number,
  ratingStats: DashboardRatingStats,
  viewPeriod = 'Last 30 days',
) {
  const hasReviews = ratingStats.reviewCount > 0 && ratingStats.rating != null;

  return [
    {
      id: 'views',
      label: 'Profile views',
      value: formatCount(profileViews),
      delta: profileViews > 0 ? viewPeriod : '—',
      deltaUp: profileViews > 0,
      context:
        profileViews > 0
          ? 'Visits to your public listing'
          : `No profile views for ${viewPeriod.toLowerCase()}`,
      icon: HiOutlineEye,
    },
    {
      id: 'leads',
      label: 'Total leads',
      value: formatCount(leadCount),
      delta: leadCount > 0 ? 'Live' : '—',
      deltaUp: leadCount > 0,
      context: leadCount > 0 ? 'All time on FinderB' : 'No enquiries received yet',
      icon: HiOutlineUsers,
    },
    {
      id: 'rating',
      label: 'Average rating',
      value: hasReviews ? ratingStats.rating!.toFixed(1) : '—',
      delta: hasReviews ? 'of 5.0' : 'No rating yet',
      deltaUp: hasReviews,
      context: hasReviews
        ? `${formatCount(ratingStats.reviewCount)} customer review${
            ratingStats.reviewCount === 1 ? '' : 's'
          }`
        : 'No customer reviews yet',
      icon: HiOutlineArrowTrendingUp,
    },
  ];
}
