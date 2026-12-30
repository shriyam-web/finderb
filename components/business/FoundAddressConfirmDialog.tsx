'use client';

import { useEffect } from 'react';
import type { FoundRegistrationAddress } from '@/lib/businessAddress';

export default function FoundAddressConfirmDialog({
  address,
  onUseSame,
  onEnterManually,
}: {
  address: FoundRegistrationAddress;
  onUseSame: () => void;
  onEnterManually: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEnterManually();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEnterManually]);

  const rows = [
    ['Building', address.building],
    ['Street and area', address.street],
    ['Landmark', address.landmark],
    ['PIN code', address.postalPin],
  ].filter(([, value]) => value);

  return (
    <div
      className="fixed inset-0 z-[10100] flex items-center justify-center bg-[#0f172a]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="found-address-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6">
        <h2 id="found-address-title" className="text-base font-bold text-[#0f172a]">
          We found these address details
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[#475569]">
          Do you want to use the same details, or enter the address manually? You can still edit anything after this.
        </p>
        <dl className="mt-4 space-y-2 rounded-xl bg-[#f8fafc] px-3.5 py-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">{label}</dt>
              <dd className="text-sm font-semibold text-[#0f273b]">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onEnterManually}
            className="rounded-xl border border-[#e2e8f0] px-4 py-2.5 text-sm font-semibold text-[#334155] hover:bg-[#f8fafc]"
          >
            Enter manually
          </button>
          <button
            type="button"
            onClick={onUseSame}
            autoFocus
            className="rounded-xl bg-[#157a3a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#116430]"
          >
            Use these details
          </button>
        </div>
      </div>
    </div>
  );
}
