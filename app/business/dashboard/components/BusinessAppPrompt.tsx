'use client';

import { useEffect, useState } from 'react';
import { PLAY_STORE_URL } from '@/lib/playStore';

const STORAGE_KEY = 'finderb.businessAppPrompt';

export default function BusinessAppPrompt() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === 'seen') return;
    } catch {
      // Private mode can block storage. Still show the prompt once for this load.
    }
    setOpen(true);
  }, []);

  const close = () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, 'seen');
    } catch {
      // The prompt can close even when storage is unavailable.
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[400] flex items-end justify-center bg-zinc-950/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="business-app-prompt-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-[#215481]">FinderB app</p>
        <h2 id="business-app-prompt-title" className="mt-2 text-xl font-bold text-zinc-950">
          Run your business from the FinderB app
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          The FinderB app is on the Play Store. Update your photos and listing, answer customers, and keep your
          profile with you. The same tools you use here are in the app.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#215481] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1a4367]"
          >
            Download the app
          </a>
          <button
            type="button"
            onClick={close}
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-zinc-200 px-4 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Continue on the web
          </button>
        </div>
      </div>
    </div>
  );
}
