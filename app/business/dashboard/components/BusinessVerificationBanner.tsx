'use client';

type BusinessVerificationBannerProps = {
  onVerify: () => void;
};

/** Minimal reminder for businesses that have not completed identity KYC. */
export default function BusinessVerificationBanner({ onVerify }: BusinessVerificationBannerProps) {
  return (
    <div className="dashboard-notice relative h-full overflow-hidden rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900">
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">Verify your business</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
            Verify your business to build trust and start getting more visibility on FinderB.
          </p>
        </div>
        <button
          type="button"
          onClick={onVerify}
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#215481] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a4367]"
        >
          Verify Now
        </button>
      </div>
    </div>
  );
}
