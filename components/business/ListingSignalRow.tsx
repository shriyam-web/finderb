'use client';

import { useEffect, useState } from 'react';
import { Clock3 } from 'lucide-react';
import { PublicBadgeChip } from '@/components/business/PublicBadgeRow';
import { isBadgeId, REPLY_PACE_HINT, type BadgeId } from '@/lib/businessBadges';

type ListSignals = {
  bestInCategory: boolean;
  averageResponse: string | null;
  badges: { id: string; label: string }[];
};

const waiters = new Map<string, Array<(value: ListSignals | null) => void>>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function flushSignals() {
  const ids = [...waiters.keys()];
  const groups = new Map(waiters);
  waiters.clear();
  flushTimer = null;
  if (!ids.length) return;
  void (async () => {
    let payload: Record<string, ListSignals> = {};
    try {
      const response = await fetch(`/api/business/signals?ids=${encodeURIComponent(ids.join(','))}`);
      if (response.ok) {
        const data = (await response.json()) as { signals?: Record<string, ListSignals> };
        payload = data.signals || {};
      }
    } catch {
      payload = {};
    }
    for (const [id, resolvers] of groups) {
      resolvers.forEach((resolve) => resolve(payload[id] ?? null));
    }
  })();
}

function useListingSignals(id: string): ListSignals | null {
  const [signals, setSignals] = useState<ListSignals | null>(null);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    const resolvers = waiters.get(id) || [];
    resolvers.push((value) => {
      if (alive) setSignals(value);
    });
    waiters.set(id, resolvers);
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(flushSignals, 40);
    return () => {
      alive = false;
    };
  }, [id]);
  return signals;
}

export function ListingSignalRow({ id }: { id: string }) {
  const signals = useListingSignals(id);
  if (!signals) return null;

  const badgeIds: BadgeId[] = [];
  for (const badge of signals.badges) {
    if (isBadgeId(badge.id) && badge.id !== 'bestInCategory' && !badgeIds.includes(badge.id)) {
      badgeIds.push(badge.id);
    }
  }
  const trusted = badgeIds.filter((badgeId) => badgeId === 'trusted');
  const others = badgeIds.filter((badgeId) => badgeId !== 'trusted');
  const showBest = signals.bestInCategory;
  const reply = signals.averageResponse?.trim() || '';
  if (!trusted.length && !others.length && !showBest && !reply) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
      {trusted.map((badgeId) => (
        <PublicBadgeChip key={badgeId} id={badgeId} />
      ))}
      {showBest ? <PublicBadgeChip id="bestInCategory" /> : null}
      {others.map((badgeId) => (
        <PublicBadgeChip key={badgeId} id={badgeId} />
      ))}
      {reply ? (
        <span className="listing-reply-chip" title={REPLY_PACE_HINT}>
          <span className="listing-reply-chip-mark" aria-hidden>
            <Clock3 size={11} strokeWidth={2.4} />
          </span>
          <span>Replies in {reply}</span>
        </span>
      ) : null}
    </div>
  );
}
