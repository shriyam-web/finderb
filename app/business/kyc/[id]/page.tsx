'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getOwnedBusiness } from '@/app/actions/business';
import { submitBusinessKyb } from '@/app/actions/businessKyb';
import { MerchantAuthPage, MerchantAuthMain } from '@/components/business/MerchantAuthShell';

type CheckKind = 'pan' | 'udyam' | 'gstin';
type Step = 1 | 2 | 3;

type KybView = {
  kycStatus: string;
  kycMethod: string | null;
  kycLegalName: string | null;
  panMasked: string | null;
  udyamNumber: string | null;
  gstin: string | null;
  gstStatus: string | null;
};

const CHECKS: {
  id: CheckKind;
  label: string;
  title: string;
  hint: string;
  placeholder: string;
}[] = [
  {
    id: 'pan',
    label: 'PAN',
    title: 'Enter PAN',
    hint: 'Owner PAN or business PAN.',
    placeholder: 'ABCDE1234F',
  },
  {
    id: 'udyam',
    label: 'Udyam',
    title: 'Enter Udyam number',
    hint: 'MSME registration for this business.',
    placeholder: 'UDYAM-UP-43-1234567',
  },
  {
    id: 'gstin',
    label: 'GSTIN',
    title: 'Enter GSTIN',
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
  const [step, setStep] = useState<Step>(1);
  const [method, setMethod] = useState<CheckKind | null>(null);
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resultOk, setResultOk] = useState(false);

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

  const selected = CHECKS.find((check) => check.id === method) || null;
  const isVerified = verified(record?.kycStatus);

  function goMethod(next: CheckKind) {
    setMethod(next);
    setValue('');
    setError('');
    setMessage('');
    setStep(2);
  }

  function goBack() {
    if (step === 2) {
      setStep(1);
      setError('');
      return;
    }
    if (step === 3) {
      setStep(1);
      setMethod(null);
      setValue('');
      setError('');
      setMessage('');
      return;
    }
    router.push('/business/dashboard');
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!businessId || !method || submitting || !value.trim()) return;
    setSubmitting(true);
    setError('');
    setMessage('');
    const result = await submitBusinessKyb(businessId, method, value);
    setSubmitting(false);
    if (!result.success) {
      setError(result.error);
      setResultOk(false);
      setStep(3);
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
    setResultOk(true);
    setStep(3);
  }

  return (
    <MerchantAuthPage>
      <MerchantAuthMain className="max-w-md font-sans">
        <div className="font-sans text-[#1a1a1a] antialiased [font-feature-settings:'kern']">
          <button
            type="button"
            onClick={goBack}
            className="mb-8 border-0 bg-transparent p-0 font-sans text-sm text-[#666] hover:text-[#1a1a1a]"
          >
            {step === 1 ? '← Dashboard' : '← Back'}
          </button>

          <p className="m-0 font-sans text-sm text-[#666]">
            Step {step} of 3
          </p>
          <h1 className="mt-2 font-sans text-2xl font-normal leading-snug tracking-normal text-[#1a1a1a]">
            Business verification
          </h1>
          {businessName && !loading ? (
            <p className="mt-1 font-sans text-sm text-[#666]">{businessName}</p>
          ) : null}

          {step === 1 ? (
            <div className="mt-10">
              <p className="m-0 font-sans text-base text-[#1a1a1a]">
                How do you want to verify?
              </p>
              <p className="mt-2 font-sans text-sm leading-relaxed text-[#666]">
                Choose one method. GSTIN is optional.
              </p>

              {record && isVerified ? (
                <p className="mt-5 font-sans text-sm text-[#1a1a1a]">
                  Status: Verified
                  {record.kycLegalName ? ` · ${record.kycLegalName}` : ''}
                </p>
              ) : null}

              <div className="mt-8 space-y-3">
                {CHECKS.map((check) => (
                  <button
                    key={check.id}
                    type="button"
                    onClick={() => goMethod(check.id)}
                    className="flex w-full items-center justify-between border border-[#ddd] bg-white px-4 py-4 text-left font-sans text-base text-[#1a1a1a] hover:border-[#999]"
                  >
                    <span>{check.label}</span>
                    <span className="text-[#999]">→</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 2 && selected ? (
            <form onSubmit={onSubmit} className="mt-10">
              <p className="m-0 font-sans text-base text-[#1a1a1a]">{selected.title}</p>
              <p className="mt-2 font-sans text-sm leading-relaxed text-[#666]">
                {selected.hint}
              </p>

              <label className="mt-8 block">
                <span className="font-sans text-sm text-[#666]">{selected.label}</span>
                <input
                  value={value}
                  onChange={(event) => setValue(event.target.value.toUpperCase())}
                  placeholder={selected.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  className="mt-2 w-full border border-[#ddd] bg-white px-3 py-3 font-sans text-base uppercase tracking-normal text-[#1a1a1a] outline-none focus:border-[#1a1a1a]"
                />
              </label>

              {error && step === 2 ? (
                <p className="mt-3 font-sans text-sm text-[#b42318]">{error}</p>
              ) : null}

              <button
                type="submit"
                disabled={submitting || !value.trim() || !businessId}
                className="mt-8 w-full border-0 bg-[#1a1a1a] px-4 py-3.5 font-sans text-base text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting
                  ? 'Verifying…'
                  : selected.id === 'gstin'
                    ? 'Save GSTIN'
                    : 'Verify my business'}
              </button>
            </form>
          ) : null}

          {step === 3 ? (
            <div className="mt-10" aria-live="polite">
              <p className="m-0 font-sans text-base text-[#1a1a1a]">
                {resultOk ? 'Done' : 'Could not verify'}
              </p>
              <p
                className={`mt-3 font-sans text-sm leading-relaxed ${
                  resultOk ? 'text-[#1a1a1a]' : 'text-[#b42318]'
                }`}
              >
                {resultOk ? message || 'Verification saved.' : error || 'Please try again.'}
              </p>

              {resultOk && record ? (
                <div className="mt-8 space-y-3 border-t border-[#eee] pt-6">
                  <div className="flex justify-between gap-4 font-sans text-sm">
                    <span className="text-[#666]">Status</span>
                    <span className="text-[#1a1a1a]">
                      {isVerified ? 'Verified' : 'Not verified'}
                    </span>
                  </div>
                  {record.kycLegalName ? (
                    <div className="flex justify-between gap-4 font-sans text-sm">
                      <span className="text-[#666]">Registered name</span>
                      <span className="text-right text-[#1a1a1a]">{record.kycLegalName}</span>
                    </div>
                  ) : null}
                  {record.panMasked ? (
                    <div className="flex justify-between gap-4 font-sans text-sm">
                      <span className="text-[#666]">PAN</span>
                      <span className="text-[#1a1a1a]">{record.panMasked}</span>
                    </div>
                  ) : null}
                  {record.udyamNumber ? (
                    <div className="flex justify-between gap-4 font-sans text-sm">
                      <span className="text-[#666]">Udyam</span>
                      <span className="text-[#1a1a1a]">{record.udyamNumber}</span>
                    </div>
                  ) : null}
                  {record.gstin ? (
                    <div className="flex justify-between gap-4 font-sans text-sm">
                      <span className="text-[#666]">GSTIN</span>
                      <span className="text-right text-[#1a1a1a]">
                        {record.gstin}
                        {record.gstStatus ? ` · ${record.gstStatus}` : ''}
                      </span>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-8 space-y-3">
                {!resultOk ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStep(2);
                      setError('');
                    }}
                    className="w-full border-0 bg-[#1a1a1a] px-4 py-3.5 font-sans text-base text-white"
                  >
                    Try again
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setMethod(null);
                    setValue('');
                    setError('');
                    setMessage('');
                  }}
                  className="w-full border border-[#ddd] bg-white px-4 py-3.5 font-sans text-base text-[#1a1a1a]"
                >
                  Verify another way
                </button>
                <Link
                  href="/business/dashboard"
                  className="block w-full border-0 bg-transparent py-2 text-center font-sans text-sm text-[#666] hover:text-[#1a1a1a]"
                >
                  Return to dashboard
                </Link>
              </div>
            </div>
          ) : null}

          <p className="mt-14 font-sans text-xs text-[#999]">Powered by Cashfree</p>
        </div>
      </MerchantAuthMain>
    </MerchantAuthPage>
  );
}
