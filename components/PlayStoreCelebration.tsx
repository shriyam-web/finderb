'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import GooglePlayBadge from '@/components/GooglePlayBadge';

const SEEN_KEY = 'finderb-play-celebrated-v4';

const CONFETTI = [
  { left: '12%', top: '18%', color: '#f9b864', rotate: '-18deg' },
  { left: '22%', top: '62%', color: '#7eb6e8', rotate: '24deg' },
  { left: '78%', top: '22%', color: '#34A853', rotate: '12deg' },
  { left: '88%', top: '58%', color: '#FBBC04', rotate: '-28deg' },
  { left: '68%', top: '74%', color: '#EA4335', rotate: '18deg' },
] as const;

export default function PlayStoreCelebration() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SEEN_KEY) === '1') return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => setOpen(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  const close = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* keep the dialog closed for this visit */
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 bg-[#071222]/50"
        aria-label="Close"
        onClick={close}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="play-celebration-title"
        className="finderb-single-font relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-[0_28px_80px_rgba(21,53,81,0.35)]"
      >
        <div className="relative overflow-hidden bg-[#153551] px-6 pb-7 pt-6">
          <div
            className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#E8811E]/40 blur-2xl"
            aria-hidden
          />
          {CONFETTI.map((piece) => (
            <span
              key={`${piece.left}-${piece.top}`}
              className="pointer-events-none absolute h-2 w-1 rounded-sm"
              style={{
                left: piece.left,
                top: piece.top,
                backgroundColor: piece.color,
                transform: `rotate(${piece.rotate})`,
              }}
              aria-hidden
            />
          ))}
          <button
            type="button"
            onClick={close}
            className="absolute right-3 top-3 rounded-full bg-white/10 p-1.5 !text-white hover:bg-white/20"
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
          <p className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium !text-white">
            Now live
          </p>
          <h2
            id="play-celebration-title"
            className="relative mt-4 max-w-[18rem] text-[1.45rem] font-semibold leading-snug !text-white"
          >
            The FinderB mobile app is on the Google Play Store now.
          </h2>
        </div>
        <div className="px-6 py-5">
          <p className="text-[15px] leading-7 !text-[#3f3f46]">
            FinderB is built for users and businesses both. Find local services, or manage your business, in the same app.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="rounded-full bg-[#e8f1f8] px-3 py-1 text-xs font-medium !text-[#215481]">
              For users
            </span>
            <span className="rounded-full bg-[#fff1e4] px-3 py-1 text-xs font-medium !text-[#9A3412]">
              For businesses
            </span>
          </div>
          <div className="mt-5">
            <GooglePlayBadge className="h-[52px] w-auto" />
          </div>
        </div>
      </div>
    </div>
  );
}
