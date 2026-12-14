'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getOwnedBusiness } from '@/app/actions/business';
import { submitBusinessKyb } from '@/app/actions/businessKyb';
import { MerchantAuthPage, MerchantAuthMain } from '@/components/business/MerchantAuthShell';

type CheckKind = 'pan' | 'udyam' | 'gstin';

type KybView = {
  kycStatus: string;
  kycMethod: string | null;
  kycLegalName: string | null;
  panMasked: string | null;
  udyamNumber: string | null;
  gstin: string | null;
  gstStatus: string | null;
};

const CHECKS: { id: CheckKind; label: string; hint: string; placeholder: string }[] = [
  {
    id: 'pan',
    label: 'PAN',
    hint: 'Owner PAN or business PAN registered with the tax department.',
    placeholder: 'ABCDE1234F',
  },
  {
    id: 'udyam',
    label: 'Udyam',
    hint: 'MSME registration number for the business.',
    placeholder: 'UDYAM-UP-43-1234567',
  },
  {
    id: 'gstin',
    label: 'GSTIN',
    hint: 'Optional. You can add this now or later.',
    placeholder: '22AAAAA0000A1Z5',
  },
];

function verified(status: string | null | undefined) {
  return /^(verified|approved)$/i.test(status || '');
}

export default function KYCPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [record, setRecord] = useState<KybView | null>(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState<CheckKind>('pan');
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    params.then(async ({ id }) => {
      setBusinessId(id);
      const result = await getOwnedBusiness(id);
      if (result.success && result.business) {
        const business = result.business;
        setBusinessName(business.businessName || business.name || 'Your business');
        setRecord({
          kycStatus: business.kycStatus || 'pending',
          kycMethod: business.kycMethod || null,
          kycLegalName: business.kycLegalName || null,
          panMasked: business.panMasked || null,
          udyamNumber: business.udyamNumber || null,
          gstin: business.gstin || null,
          gstStatus: business.gstStatus || null,
        });
      }
      setLoading(false);
    });
  }, [params]);

  const selected = CHECKS.find((check) => check.id === method) || CHECKS[0];
  const isVerified = verified(record?.kycStatus);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!businessId || submitting) return;
    setSubmitting(true);
    setError('');
    setMessage('');
    const result = await submitBusinessKyb(businessId, method, value);
    setSubmitting(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setRecord({
      kycStatus: result.kycStatus,
      kycMethod: result.kycMethod,
      kycLegalName: result.kycLegalName,
      panMasked: result.panMasked,
      udyamNumber: result.udyamNumber,
      gstin: result.gstin,
      gstStatus: result.gstStatus,
    });
    setValue('');
    setMessage(result.message);
  }

  return (
    <MerchantAuthPage>
      <MerchantAuthMain className="max-w-xl">
        <button
          type="button"
          onClick={() => router.push('/business/dashboard')}
          className="mb-7 text-sm font-medium text-[#5b6b7c] transition hover:text-[#122033]"
        >
          ← Dashboard
        </button>

        <header className="mb-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5b6b7c]">
            Identity
          </p>
          <h1 className="mt-2.5 text-[1.85rem] font-semibold leading-tight tracking-[-0.03em] text-[#122033] sm:text-[2rem]">
            Business verification
          </h1>
          {businessName && !loading ? (
            <p className="mt-2 text-[15px] font-medium text-[#1a4f73]">{businessName}</p>
          ) : null}
          <p className="mt-3.5 max-w-md text-[15px] leading-relaxed text-[#5b6b7c]">
            Confirm the business with PAN or Udyam. GSTIN is optional and can wait.
          </p>
        </header>

        {record ? (
          <section className="mb-7 space-y-3 border-y border-[#e6ebf0] py-4" aria-live="polite">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[13px] text-[#5b6b7c]">Status</span>
              <span
                className={`text-sm font-semibold ${isVerified ? 'text-[#0f6b4c]' : 'text-[#122033]'}`}
              >
                {isVerified ? 'Verified' : 'Not verified'}
              </span>
            </div>
            {record.kycLegalName ? (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[13px] text-[#5b6b7c]">Registered name</span>
                <span className="text-right text-sm font-medium text-[#122033]">
                  {record.kycLegalName}
                </span>
              </div>
            ) : null}
            {record.panMasked ? (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[13px] text-[#5b6b7c]">PAN</span>
                <span className="text-sm font-medium tracking-wide text-[#122033]">
                  {record.panMasked}
                </span>
              </div>
            ) : null}
            {record.udyamNumber ? (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[13px] text-[#5b6b7c]">Udyam</span>
                <span className="text-sm font-medium tracking-wide text-[#122033]">
                  {record.udyamNumber}
                </span>
              </div>
            ) : null}
            {record.gstin ? (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[13px] text-[#5b6b7c]">GSTIN</span>
                <span className="text-right text-sm font-medium tracking-wide text-[#122033]">
                  {record.gstin}
                  {record.gstStatus ? ` · ${record.gstStatus}` : ''}
                </span>
              </div>
            ) : null}
          </section>
        ) : null}

        <form onSubmit={onSubmit} className="space-y-5">
          <div
            className="grid grid-cols-3 gap-1 rounded-full bg-[#f6f8fa] p-1"
            role="tablist"
            aria-label="Verification method"
          >
            {CHECKS.map((check) => {
              const on = method === check.id;
              return (
                <button
                  key={check.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    setMethod(check.id);
                    setError('');
                    setMessage('');
                  }}
                  className={`rounded-full px-2 py-2.5 text-sm font-semibold transition ${
                    on
                      ? 'bg-white text-[#122033] shadow-[0_1px_2px_rgba(18,32,51,0.08)]'
                      : 'bg-transparent text-[#5b6b7c]'
                  }`}
                >
                  {check.label}
                </button>
              );
            })}
          </div>

          <label className="block">
            <span className="text-sm font-semibold text-[#122033]">{selected.label}</span>
            <span className="mt-1 block text-[13px] leading-snug text-[#5b6b7c]">
              {selected.hint}
            </span>
            <input
              value={value}
              onChange={(event) => setValue(event.target.value.toUpperCase())}
              placeholder={selected.placeholder}
              autoComplete="off"
              spellCheck={false}
              className="mt-3 w-full rounded-[0.85rem] border border-[#e6ebf0] bg-white px-4 py-3.5 text-[15px] font-medium uppercase tracking-[0.08em] text-[#122033] outline-none transition focus:border-[#9db4c7] focus:shadow-[0_0_0_3px_rgba(26,79,115,0.12)]"
            />
          </label>

          {error ? <p className="text-sm leading-relaxed text-[#b42318]">{error}</p> : null}
          {message ? <p className="text-sm leading-relaxed text-[#0f6b4c]">{message}</p> : null}

          <button
            type="submit"
            disabled={submitting || !value.trim() || !businessId}
            className="w-full rounded-[0.9rem] bg-[#1a4f73] px-5 py-3.5 text-[15px] font-semibold text-white transition hover:bg-[#143a56] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {submitting ? 'Verifying…' : method === 'gstin' ? 'Save GSTIN' : 'Verify my business'}
          </button>
        </form>

        <Link
          href="/business/dashboard"
          className="mt-6 inline-block text-sm font-medium text-[#5b6b7c] transition hover:text-[#122033]"
        >
          Return to dashboard
        </Link>
      </MerchantAuthMain>
    </MerchantAuthPage>
  );
}
