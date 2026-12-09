'use client';

import { useEffect, useMemo, useState } from 'react';
import { getPositioningDesk, sendPositioningEnquiry } from '@/app/actions/positioning';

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
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

export default function GrowthOpportunities({ businessId }: { businessId: string }) {
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [phone, setPhone] = useState('');
  const [kind, setKind] = useState<Kind | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [surface, setSurface] = useState<Surface>('results');
  const [position, setPosition] = useState<number | ''>('');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getPositioningDesk(businessId).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setCategories(result.categories);
        setRequests(result.requests);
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

  const visibleCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = q
      ? categories.filter((category) =>
          `${category.parentName || ''} ${category.name}`.toLowerCase().includes(q),
        )
      : categories;
    return rows.slice(0, 12);
  }, [categories, query]);

  async function submit() {
    if (!kind) return;
    setBusy(true);
    setError('');
    const result = await sendPositioningEnquiry(businessId, {
      kind,
      categoryId,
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
    setKind(null);
    setMessage('');
    setPosition('');
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Growth opportunities</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
          Paid placements put your business in front of people already browsing FinderB. Send an enquiry and the FinderB team will confirm availability, the category, and the price before anything goes live.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="bg-gradient-to-br from-[#153551] to-[#215481] px-5 py-5 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-200">Sponsored ranking</p>
            <h2 className="mt-1 text-lg font-semibold">Positions 1, 2 and 3</h2>
            <p className="mt-2 text-sm leading-6 text-white/80">
              Your listing stays in an exact spot. Other businesses keep the normal order underneath.
            </p>
          </div>
          <div className="space-y-3 px-5 py-4 text-sm leading-6 text-slate-600">
            <p>Each category has three paid spots, chosen separately for the home screen and for category or search results.</p>
            <ul className="space-y-1.5">
              <li>A Sponsored label shows on the card only while the placement is active.</li>
              <li>The label comes off when the placement ends or is removed.</li>
              <li>The same business is not placed twice in one list unless FinderB agrees.</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                setKind('ranking');
                setError('');
              }}
              className="rounded-full bg-[#215481] px-4 py-2 text-sm font-semibold text-white"
            >
              Enquire about a ranking
            </button>
          </div>
        </article>

        <article className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="bg-gradient-to-br from-[#7c4a12] to-[#d97706] px-5 py-5 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-100">Category banner</p>
            <h2 className="mt-1 text-lg font-semibold">Up to three banners</h2>
            <p className="mt-2 text-sm leading-6 text-white/85">
              A banner sits at the top of a category page and opens your FinderB profile.
            </p>
          </div>
          <div className="space-y-3 px-5 py-4 text-sm leading-6 text-slate-600">
            <p>People see it when they open that category, including from Explore. The banners rotate on their own.</p>
            <ul className="space-y-1.5">
              <li>Every banner carries a Sponsored label.</li>
              <li>A category can have three active banners at once, not more.</li>
              <li>The banner leaves the page when it is turned off or removed.</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                setKind('banner');
                setError('');
              }}
              className="rounded-full bg-[#b45309] px-4 py-2 text-sm font-semibold text-white"
            >
              Enquire about a banner
            </button>
          </div>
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
              <p className="mt-1 text-sm text-slate-500">This does not start a charge. FinderB contacts you before a placement goes live.</p>
            </div>
            <button type="button" onClick={() => setKind(null)} className="text-sm text-slate-500">
              Close
            </button>
          </div>
          <label className="block text-sm font-medium text-slate-700">
            Category
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search categories"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
            {visibleCategories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                  categoryId === category.id ? 'bg-[#215481] text-white' : 'hover:bg-slate-50'
                }`}
              >
                <span className="font-medium">{category.name}</span>
                {category.parentName ? (
                  <span className={`ml-2 text-xs ${categoryId === category.id ? 'text-white/75' : 'text-slate-400'}`}>
                    {category.parentName}
                  </span>
                ) : null}
              </button>
            ))}
            {!visibleCategories.length ? <p className="px-2 py-3 text-sm text-slate-400">No category matches.</p> : null}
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
              placeholder="Category, dates, and anything FinderB should know."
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
    </div>
  );
}
