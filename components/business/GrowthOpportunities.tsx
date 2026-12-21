'use client';

import { useEffect, useMemo, useState } from 'react';
import { getPositioningDesk, sendPositioningEnquiry } from '@/app/actions/positioning';
import GrowthBadgeGuide from '@/components/business/GrowthBadgeGuide';
import { formatIstShortStamp } from '@/lib/formatDateTime';

type Kind = 'ranking' | 'banner';
type Surface = 'home' | 'results' | 'both';

type RequestRow = {
  id: string;
  kind: Kind;
  categoryName: string;
  surface: Surface | null;
  position: number | null;
  message: string;
  status: 'new' | 'contacted' | 'closed';
  createdAt: string;
};

type CategoryOption = { id: string; name: string; parentName: string | null };

const STATUS_LABEL = { new: 'Sent', contacted: 'FinderB replied', closed: 'Closed' };

function when(value: string) {
  return formatIstShortStamp(value);
}

export default function GrowthOpportunities({ businessId }: { businessId: string }) {
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [businessCategory, setBusinessCategory] = useState<CategoryOption | null>(null);
  const [phone, setPhone] = useState('');
  const [kind, setKind] = useState<Kind | null>(null);
  const [surface, setSurface] = useState<Surface>('results');
  const [position, setPosition] = useState<number | ''>('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getPositioningDesk(businessId).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setRequests(result.requests);
        setBusinessCategory(result.businessCategory || null);
        setPhone(result.phone || '');
      } else {
        setError(result.error);
      }
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [businessId]);

  const categoryLabel = useMemo(
    () => businessCategory?.name || requests[0]?.categoryName || 'Your listing category',
    [businessCategory, requests],
  );

  async function submit() {
    if (!kind) return;
    setBusy(true);
    setError('');
    const result = await sendPositioningEnquiry(businessId, {
      kind,
      categoryId: businessCategory?.id || undefined,
      surface: kind === 'ranking' ? surface : undefined,
      position: kind === 'ranking' && position ? position : undefined,
      message,
      contactPhone: phone,
    });
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setRequests(result.requests);
    if (result.businessCategory) setBusinessCategory(result.businessCategory);
    setKind(null);
    setMessage('');
    setPosition('');
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Growth opportunities</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
          Paid placements use your own listing category. Send an enquiry — FinderB confirms the price before anything goes live. Profile badges are separate and show customers why this shop is worth a call.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Sponsored ranking</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">Positions 1, 2 and 3</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Stay fixed at the top of home or category search in your own category. A Sponsored label shows only while the spot is active.
          </p>
          <button
            type="button"
            onClick={() => {
              setKind('ranking');
              setError('');
            }}
            className="mt-4 rounded-full bg-[#215481] px-4 py-2 text-sm font-semibold text-white"
          >
            Enquire about ranking
          </button>
        </article>

        <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Category banner</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">Up to three banners</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            A banner rotates at the top of your category page. Taps open your FinderB profile. Every banner shows Sponsored.
          </p>
          <button
            type="button"
            onClick={() => {
              setKind('banner');
              setError('');
            }}
            className="mt-4 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800"
          >
            Enquire about banner
          </button>
        </article>
      </div>

      {kind ? (
        <form
          className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {kind === 'ranking' ? 'Ranking enquiry' : 'Banner enquiry'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Runs in your category. This does not start a charge — FinderB contacts you first.
              </p>
            </div>
            <button type="button" onClick={() => setKind(null)} className="text-sm text-slate-500">
              Close
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
            <p className="text-xs font-medium text-slate-500">Category</p>
            <p className="text-sm font-semibold text-slate-900">{categoryLabel}</p>
            {businessCategory?.parentName ? (
              <p className="text-xs text-slate-400">{businessCategory.parentName}</p>
            ) : null}
          </div>
          {kind === 'ranking' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Where it should show
                <select
                  value={surface}
                  onChange={(event) => setSurface(event.target.value as Surface)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="home">Home screen</option>
                  <option value="results">Category and search</option>
                  <option value="both">Both</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Preferred position
                <select
                  value={position}
                  onChange={(event) => setPosition(event.target.value ? Number(event.target.value) : '')}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="">Any open spot</option>
                  <option value="1">#1</option>
                  <option value="2">#2</option>
                  <option value="3">#3</option>
                </select>
              </label>
            </div>
          ) : null}
          <label className="block text-sm font-medium text-slate-700">
            Phone
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            What you want
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              placeholder="Dates, goals, or anything FinderB should know."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </label>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <button
            type="submit"
            disabled={busy || !ready}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? 'Sending…' : 'Send enquiry'}
          </button>
        </form>
      ) : error ? (
        <p className="text-sm text-rose-600">{error}</p>
      ) : null}

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-base font-semibold text-slate-900">Your enquiries</h2>
        {!ready ? <p className="mt-3 text-sm text-slate-400">Loading…</p> : null}
        {ready && requests.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No enquiries yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {requests.map((request) => (
              <li key={request.id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {request.kind === 'ranking' ? 'Ranking' : 'Banner'} · {request.categoryName}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {STATUS_LABEL[request.status]}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {when(request.createdAt)}
                  {request.kind === 'ranking'
                    ? ` · ${request.surface === 'home' ? 'Home' : request.surface === 'both' ? 'Home and search' : 'Category and search'}${request.position ? ` · #${request.position}` : ''}`
                    : ''}
                </p>
                <p className="mt-1 text-sm text-slate-600">{request.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <GrowthBadgeGuide businessId={businessId} />
    </div>
  );
}
