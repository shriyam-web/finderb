'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { getGrowthBadgeDesk } from '@/app/actions/growthBadges';
import { PublicBadgeChip } from '@/components/business/PublicBadgeRow';
import { BADGE_COPY, BADGE_IDS, BADGE_LABEL, type BadgeId } from '@/lib/businessBadges';

type LiveBadge = { id: string; active: boolean; detail: string };

const VERIFIED = {
  title: 'Verified on FinderB',
  eligibility: [
    "FinderB confirms this business's identity and listing details.",
    'The tick is awarded by FinderB. It cannot be turned on from the dashboard.',
  ],
  benefits: [
    'A green tick appears beside the business name on the public profile.',
    'The same tick shows in search results and category lists.',
  ],
};

function StatusPill({ on, pending }: { on: boolean; pending: boolean }) {
  const label = pending ? 'Checking…' : on ? 'On your profile' : 'Not eligible';
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        on ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {label}
    </span>
  );
}

function Lines({ label, items }: { label: string; items: readonly string[] }) {
  return (
    <div className="mt-3">
      <p className="text-sm font-semibold text-slate-900">{label}</p>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((line) => (
          <li key={line} className="flex items-start gap-2 text-sm leading-6 text-slate-600">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#215481]" aria-hidden />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Card({
  sample,
  title,
  on,
  pending,
  detail,
  eligibility,
  benefits,
}: {
  sample: ReactNode;
  title: string;
  on: boolean;
  pending: boolean;
  detail: string;
  eligibility: readonly string[];
  benefits: readonly string[];
}) {
  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="mb-3">{sample}</div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <StatusPill on={on} pending={pending} />
      </div>
      <p className="mt-2 text-sm leading-6 text-slate-600">{detail}</p>
      <Lines label="How to earn it" items={eligibility} />
      <Lines label="What customers see" items={benefits} />
    </article>
  );
}

export default function GrowthBadgeGuide({ businessId }: { businessId: string }) {
  const [badges, setBadges] = useState<LiveBadge[] | null>(null);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getGrowthBadgeDesk(businessId).then((result) => {
      if (cancelled || !result.success) {
        if (!cancelled) setBadges([]);
        return;
      }
      setVerified(result.verified);
      setBadges(result.badges);
    });
    return () => {
      cancelled = true;
    };
  }, [businessId]);

  const pending = badges === null;
  const byId = new Map((badges || []).map((badge) => [badge.id, badge]));

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900">How these badges help you</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          These marks appear on your public profile when the rules are met. Customers see them before they call or visit.
        </p>
      </div>

      <Card
        sample={
          <span className="inline-flex items-center gap-2 rounded-2xl bg-emerald-50 px-3.5 py-3">
            <span className="text-lg font-extrabold tracking-tight text-slate-900">Your business</span>
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#16A34A] text-white">
              <Check size={12} strokeWidth={3} aria-hidden />
            </span>
          </span>
        }
        title={VERIFIED.title}
        on={verified}
        pending={pending}
        detail={
          pending
            ? 'Checking this listing…'
            : verified
              ? "FinderB has confirmed this business's identity and listing details."
              : 'Waiting for FinderB to confirm this shop.'
        }
        eligibility={VERIFIED.eligibility}
        benefits={VERIFIED.benefits}
      />

      {BADGE_IDS.map((id: BadgeId) => {
        const live = byId.get(id);
        return (
          <Card
            key={id}
            sample={<PublicBadgeChip id={id} large />}
            title={BADGE_LABEL[id]}
            on={Boolean(live?.active)}
            pending={pending}
            detail={live?.detail || (pending ? 'Checking this listing…' : 'Opens once your shop numbers are in.')}
            eligibility={BADGE_COPY[id].eligibility}
            benefits={BADGE_COPY[id].benefits}
          />
        );
      })}
    </section>
  );
}
