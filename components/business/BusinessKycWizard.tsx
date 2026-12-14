'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MerchantAuthPage, MerchantAuthMain } from '@/components/business/MerchantAuthShell';

type CheckKind = 'pan' | 'udyam' | 'gstin';
type Step = 1 | 2 | 3;

export type KybView = {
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
    hint: 'Owner PAN or company PAN. Name must match the listing legal name.',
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
    hint: 'GST identification number for this business.',
    placeholder: '22AAAAA0000A1Z5',
  },
];

function verified(status: string | null | undefined) {
  return /^(verified|approved)$/i.test(status || '');
}

type NameMismatch = {
  success: false;
  code: 'NAME_MISMATCH';
  error: string;
  registeredName: string;
  applyField: 'owner_name' | 'businessName';
  applyLabel: string;
};

type SubmitResult =
  | ({ success: true; message: string } & KybView)
  | NameMismatch
  | { success: false; error: string; code?: undefined };

type BusinessKycWizardProps = {
  businessName: string;
  initialRecord?: KybView | null;
  dashboardHref?: string;
  canSubmit?: boolean;
  onSubmitCheck: (method: CheckKind, value: string) => Promise<SubmitResult>;
  onApplyName?: (
    method: CheckKind,
    value: string,
    registeredName: string,
    applyField: 'owner_name' | 'businessName',
  ) => Promise<SubmitResult>;
  onExit?: () => void;
};

function VerificationGraphic() {
  return (
    <aside className="flex flex-col justify-center">
      <div className="ml-[calc(50%-50vw)] w-screen overflow-hidden lg:ml-0 lg:w-full lg:rounded-2xl">
        <Image
          src="/brands/kyc-unverified-to-verified.jpg"
          alt="Unverified business becoming FinderB verified"
          width={864}
          height={759}
          className="h-auto w-full object-contain object-top"
          sizes="100vw"
          priority
        />
      </div>
      <div className="mt-6 hidden max-w-lg lg:block">
        <p className="m-0 font-sans text-sm text-[#666]">Unverified → FinderB Verified</p>
        <h2 className="mt-2 font-sans text-2xl font-normal leading-snug text-[#1a1a1a]">
          Stand out once your business is verified.
        </h2>
        <p className="mt-2 font-sans text-sm leading-relaxed text-[#666]">
          Confirm identity with PAN, Udyam, or GSTIN so customers know the listing is genuine.
        </p>
      </div>
    </aside>
  );
}

export function BusinessKycWizard({
  businessName,
  initialRecord = null,
  dashboardHref = '/business/dashboard',
  canSubmit = true,
  onSubmitCheck,
  onApplyName,
  onExit,
}: BusinessKycWizardProps) {
  const [record, setRecord] = useState<KybView | null>(initialRecord);
  const [step, setStep] = useState<Step>(1);
  const [method, setMethod] = useState<CheckKind | null>(null);
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resultOk, setResultOk] = useState(false);
  const [mismatch, setMismatch] = useState<NameMismatch | null>(null);

  const selected = CHECKS.find((check) => check.id === method) || null;
  const isVerified = verified(record?.kycStatus);

  function clearOutcome() {
    setError('');
    setMessage('');
    setMismatch(null);
    setResultOk(false);
  }

  function applyResult(result: SubmitResult) {
    if (!result.success) {
      if (result.code === 'NAME_MISMATCH') {
        setMismatch(result);
        setError(result.error);
      } else {
        setMismatch(null);
        setError(result.error);
      }
      setResultOk(false);
      setStep(3);
      return;
    }
    setMismatch(null);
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

  function goMethod(next: CheckKind) {
    setMethod(next);
    setValue('');
    clearOutcome();
    setStep(2);
  }

  function goBack() {
    if (step === 2) {
      setStep(1);
      clearOutcome();
      return;
    }
    if (step === 3) {
      if (mismatch) {
        setStep(2);
        clearOutcome();
        return;
      }
      setStep(1);
      setMethod(null);
      setValue('');
      clearOutcome();
      return;
    }
    if (onExit) onExit();
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!method || submitting || !value.trim() || !canSubmit) return;
    setSubmitting(true);
    clearOutcome();
    const result = await onSubmitCheck(method, value);
    setSubmitting(false);
    applyResult(result);
  }

  async function onApplyMismatch() {
    if (!method || !mismatch || !onApplyName || submitting || !value.trim()) return;
    setSubmitting(true);
    const result = await onApplyName(
      method,
      value,
      mismatch.registeredName,
      mismatch.applyField,
    );
    setSubmitting(false);
    applyResult(result);
  }

  return (
    <MerchantAuthPage>
      <MerchantAuthMain className="font-sans">
        <div className="mx-auto w-full max-w-6xl">
          {step === 1 && !onExit ? (
            <Link
              href={dashboardHref}
              className="mb-0 inline-block font-sans text-sm text-[#666] hover:text-[#1a1a1a] lg:hidden"
            >
              ← Dashboard
            </Link>
          ) : (
            <button
              type="button"
              onClick={goBack}
              className="mb-0 border-0 bg-transparent p-0 font-sans text-sm text-[#666] hover:text-[#1a1a1a] lg:hidden"
            >
              {step === 1 ? '← Close' : '← Back'}
            </button>
          )}

          <div className="grid gap-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,440px)] lg:items-stretch lg:gap-10">
          <VerificationGraphic />

          <div className="relative z-10 -mx-4 -mt-[28vw] rounded-t-2xl bg-white px-5 pb-8 pt-6 font-sans text-[#1a1a1a] antialiased shadow-[0_-8px_24px_rgba(0,0,0,0.04)] sm:-mx-6 sm:-mt-[24vw] sm:px-6 sm:pb-10 sm:pt-7 lg:sticky lg:top-28 lg:mx-0 lg:mt-0 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none">
            <button
              type="button"
              onClick={goBack}
              className="mb-8 hidden border-0 bg-transparent p-0 font-sans text-sm text-[#666] hover:text-[#1a1a1a] lg:inline-block"
            >
              {step === 1 ? (onExit ? '← Close' : '← Dashboard') : '← Back'}
            </button>

            <h1 className="m-0 break-words font-sans text-[1.35rem] font-normal leading-tight tracking-normal text-[#1a1a1a] sm:text-2xl sm:leading-snug">
              {businessName
                ? `${businessName} Business Verification`
                : 'FinderB Business Verification'}
            </h1>

            {step === 1 ? (
              <div className="mt-5 lg:mt-10">
                <p className="m-0 font-sans text-base leading-snug text-[#1a1a1a]">
                  How do you want to verify?
                </p>
                <p className="mt-1.5 font-sans text-sm leading-relaxed text-[#666]">
                  Choose one method to continue.
                </p>

                {record && isVerified ? (
                  <p className="mt-4 font-sans text-sm text-[#1a1a1a]">
                    Status: Verified
                    {record.kycLegalName ? ` · ${record.kycLegalName}` : ''}
                  </p>
                ) : null}

                <div className="mt-5 space-y-2.5 lg:mt-8 lg:space-y-3">
                  {CHECKS.map((check) => (
                    <button
                      key={check.id}
                      type="button"
                      onClick={() => goMethod(check.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-[#e5e5e5] bg-white px-4 py-3.5 text-left font-sans text-base text-[#1a1a1a] hover:border-[#999] lg:rounded-none lg:border-[#ddd] lg:py-4"
                    >
                      <span>{check.label}</span>
                      <span className="text-[#999]">→</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 2 && selected ? (
              <form onSubmit={onSubmit} className="mt-5 lg:mt-10">
                <p className="m-0 font-sans text-base text-[#1a1a1a]">{selected.title}</p>
                <p className="mt-1 font-sans text-sm leading-relaxed text-[#666] lg:mt-2">{selected.hint}</p>

                <label className="mt-5 block lg:mt-8">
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

                <button
                  type="submit"
                  disabled={submitting || !value.trim() || !canSubmit}
                  className="mt-5 w-full border-0 bg-[#1a1a1a] px-4 py-3.5 font-sans text-base text-white disabled:cursor-not-allowed disabled:opacity-40 lg:mt-8"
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
              <div className="mt-5 lg:mt-10" aria-live="polite">
                <p className="m-0 font-sans text-base text-[#1a1a1a]">
                  {resultOk ? 'Done' : mismatch ? 'Name mismatch' : 'Could not verify'}
                </p>
                <p
                  className={`mt-3 font-sans text-sm leading-relaxed ${
                    resultOk ? 'text-[#1a1a1a]' : 'text-[#b42318]'
                  }`}
                >
                  {resultOk ? message || 'Verification saved.' : error || 'Please try again.'}
                </p>

                {mismatch ? (
                  <div className="mt-5 rounded-xl border border-[#f0d5c8] bg-[#fff8f5] px-4 py-4">
                    <p className="m-0 font-sans text-sm text-[#666]">Name on document</p>
                    <p className="mt-1 font-sans text-base text-[#1a1a1a]">{mismatch.registeredName}</p>
                  </div>
                ) : null}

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
                  {mismatch && onApplyName ? (
                    <>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void onApplyMismatch()}
                        className="w-full border-0 bg-[#1a1a1a] px-4 py-3.5 font-sans text-base text-white disabled:opacity-40"
                      >
                        {submitting ? 'Applying…' : mismatch.applyLabel}
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          setStep(2);
                          clearOutcome();
                        }}
                        className="w-full border border-[#ddd] bg-white px-4 py-3.5 font-sans text-base text-[#1a1a1a]"
                      >
                        Cancel
                      </button>
                    </>
                  ) : null}
                  {!resultOk && !mismatch ? (
                    <button
                      type="button"
                      onClick={() => {
                        setStep(2);
                        clearOutcome();
                      }}
                      className="w-full border-0 bg-[#1a1a1a] px-4 py-3.5 font-sans text-base text-white"
                    >
                      Try again
                    </button>
                  ) : null}
                  {!mismatch ? (
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        setMethod(null);
                        setValue('');
                        clearOutcome();
                      }}
                      className="w-full border border-[#ddd] bg-white px-4 py-3.5 font-sans text-base text-[#1a1a1a]"
                    >
                      Verify another way
                    </button>
                  ) : null}
                  <Link
                    href={dashboardHref}
                    className="block w-full border-0 bg-transparent py-2 text-center font-sans text-sm text-[#666] hover:text-[#1a1a1a]"
                  >
                    Return to dashboard
                  </Link>
                </div>
              </div>
            ) : null}

            <div className="mt-8 flex items-center gap-2 lg:mt-14">
              <span className="font-sans text-xs text-[#999]">Powered by</span>
              <Image
                src="/brands/cashfree-logo.svg"
                alt="Cashfree"
                width={88}
                height={20}
                className="h-4 w-auto opacity-80"
              />
            </div>
          </div>
          </div>
        </div>
      </MerchantAuthMain>
    </MerchantAuthPage>
  );
}
