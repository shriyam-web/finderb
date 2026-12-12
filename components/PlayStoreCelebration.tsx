'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import GooglePlayBadge from '@/components/GooglePlayBadge';

const SEEN_KEY = 'finderb-play-celebrated-v4';

export default function PlayStoreCelebration() {
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 bg-black/60"
        aria-label="Close"
        onClick={close}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="play-celebration-title"
        className="play-celebration finderb-single-font relative w-full max-w-[26rem] rounded-2xl border px-5 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={close}
          className="play-celebration-close absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full"
          aria-label="Dismiss"
        >
          <X size={16} />
        </button>
        <h2
          id="play-celebration-title"
          className="pr-8 text-[1.35rem] font-semibold leading-snug tracking-tight text-zinc-950 sm:text-2xl"
        >
          The FinderB mobile app is on the Google Play Store now.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600">
          FinderB is built for users and businesses both. Find local services, or manage your business, in the same app.
        </p>
        <div className="mt-5">
          <GooglePlayBadge className="h-12 w-auto" />
        </div>
      </div>
    </div>
  );
}
