'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MerchantAuthPage, MerchantAuthMain } from '@/components/business/MerchantAuthShell';
import {
  businessVerifyPath,
  businessVerifyPathHint,
  type BusinessVerifyPath,
} from '@/lib/businessEntityType';

type CheckKind = 'pan' | 'udyam' | 'gstin' | 'cin';
type Step = 1 | 2 | 3;

export type KybView = {
  kycStatus: string;
  kycMethod: string | null;
  kycLegalName: string | null;
  panMasked: string | null;
  udyamNumber: string | null;
  gstin: string | null;
  gstStatus: string | null;
  cinNumber?: string | null;
  entityType?: string | null;
  ownerKycStatus?: string | null;
  ownerKycName?: string | null;
};

const CHECK_META: Record<
  CheckKind,
  { label: string; title: string; hint: string; placeholder: string }
> = {
  pan: {
    label: 'PAN',
    title: 'Enter PAN',
    hint: 'Owner PAN. Must match the DigiLocker-verified owner.',
    placeholder: 'ABCDE1234F',
  },
  udyam: {
    label: 'Udyam',
    title: 'Enter Udyam number',
    hint: 'MSME registration for this business.',
    placeholder: 'UDYAM-UP-43-1234567',
  },
  gstin: {
    label: 'GSTIN',
    title: 'Enter GSTIN',
    hint: 'Optional. Never grants the public tick by itself.',
    placeholder: '22AAAAA0000A1Z5',
  },
  cin: {
    label: 'CIN',
    title: 'Enter company CIN',
    hint: 'MCA Corporate Identification Number. You must be listed as a director.',
    placeholder: 'U72900KA2015PTC082988',
  },
};

function verified(status: string | null | undefined) {
  return /^(verified|approved)$/i.test(status || '');
}

function ownerVerified(status: string | null | undefined) {
  return /^(verified)$/i.test(status || '');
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

type DigilockerStartResult =
  | { success: true; url: string; verificationId: string; message: string }
  | { success: false; error: string };

type BusinessKycWizardProps = {
  businessName: string;
  initialRecord?: KybView | null;
  dashboardHref?: string;
  canSubmit?: boolean;
  autoCompleteOwner?: boolean;
  onStartOwnerDigilocker: () => Promise<DigilockerStartResult>;
  onCompleteOwnerDigilocker: () => Promise<SubmitResult>;
  onSubmitCheck: (method: CheckKind, value: string) => Promise<SubmitResult>;
  onApplyName?: (
    method: CheckKind | 'owner',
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
          Owner first, then the business.
        </h2>
        <p className="mt-2 font-sans text-sm leading-relaxed text-[#666]">
          DigiLocker confirms the person. PAN, Udyam, or CIN links them to the listing — without
          storing KYC document files on FinderB.
        </p>
      </div>
    </aside>
  );
}

function methodsForPath(path: BusinessVerifyPath): CheckKind[] {
  if (path === 'company_cin') return ['cin', 'gstin'];
  if (path === 'manual_only') return ['gstin'];
  return ['pan', 'udyam', 'gstin'];
}

export function BusinessKycWizard({
  businessName,
  initialRecord = null,
  dashboardHref = '/business/dashboard',
  canSubmit = true,
  autoCompleteOwner = false,
  onStartOwnerDigilocker,
  onCompleteOwnerDigilocker,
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
  const [ownerPhase, setOwnerPhase] = useState(false);

  const path = businessVerifyPath(record?.entityType);
  const checks = useMemo(() => methodsForPath(path), [path]);
  const selected = method ? CHECK_META[method] : null;
  const isVerified = verified(record?.kycStatus);
  const isOwnerOk = ownerVerified(record?.ownerKycStatus);

  useEffect(() => {
    if (!autoCompleteOwner || !canSubmit || isOwnerOk) return;
    let cancelled = false;
    (async () => {
      setSubmitting(true);
      const result = await onCompleteOwnerDigilocker();
      if (cancelled) return;
      setSubmitting(false);
      setOwnerPhase(true);
      applyResult(result, true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCompleteOwner, canSubmit]);

  function clearOutcome() {
    setError('');
    setMessage('');
    setMismatch(null);
    setResultOk(false);
  }

  function applyResult(result: SubmitResult, fromOwner = false) {
    setOwnerPhase(fromOwner);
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
      cinNumber: result.cinNumber,
      entityType: result.entityType ?? record?.entityType,
      ownerKycStatus: result.ownerKycStatus,
      ownerKycName: result.ownerKycName,
    });
    setValue('');
    setMessage(result.message);
    setResultOk(true);
    setStep(3);
  }

  function goMethod(next: CheckKind) {
    if (!isOwnerOk && next !== 'gstin') {
      setError('Verify the owner with DigiLocker first.');
      return;
    }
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
        setStep(ownerPhase ? 1 : 2);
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

  async function onStartOwner() {
    if (submitting || !canSubmit) return;
    setSubmitting(true);
    clearOutcome();
    const result = await onStartOwnerDigilocker();
    setSubmitting(false);
    if (!result.success) {
      setOwnerPhase(true);
      setError(result.error);
      setResultOk(false);
      setStep(3);
      return;
    }
    window.location.href = result.url;
  }

  async function onFinishOwner() {
    if (submitting || !canSubmit) return;
    setSubmitting(true);
    clearOutcome();
    const result = await onCompleteOwnerDigilocker();
    setSubmitting(false);
    applyResult(result, true);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!method || submitting || !value.trim() || !canSubmit) return;
    setSubmitting(true);
    clearOutcome();
    const result = await onSubmitCheck(method, value);
    setSubmitting(false);
    applyResult(result, false);
  }

  async function onApplyMismatch() {
    if (!mismatch || !onApplyName || submitting) return;
    setSubmitting(true);
    const applyMethod = ownerPhase ? 'owner' : method;
    if (!applyMethod) {
      setSubmitting(false);
      return;
    }
    const result = await onApplyName(
      applyMethod,
      value,
      mismatch.registeredName,
      mismatch.applyField,
    );
    setSubmitting(false);
    applyResult(result, ownerPhase);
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
                    {isOwnerOk ? 'Verify the business' : 'Step 1 — Verify the owner'}
                  </p>
                  <p className="mt-1.5 font-sans text-sm leading-relaxed text-[#666]">
                    {businessVerifyPathHint(record?.entityType)}
                  </p>

                  <div className="mt-4 space-y-2 rounded-xl border border-[#eee] bg-[#fafafa] px-4 py-3 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="text-[#666]">Owner DigiLocker</span>
                      <span className="text-[#1a1a1a]">
                        {isOwnerOk
                          ? `Verified${record?.ownerKycName ? ` · ${record.ownerKycName}` : ''}`
                          : 'Not done'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#666]">Business tick</span>
                      <span className="text-[#1a1a1a]">
                        {isVerified
                          ? `Verified${record?.kycLegalName ? ` · ${record.kycLegalName}` : ''}`
                          : record?.kycStatus === 'pending_review' ||
                              record?.kycStatus === 'owner_verified'
                            ? 'Awaiting FinderB review'
                            : 'Not verified'}
                      </span>
                    </div>
                  </div>

                  {!isOwnerOk ? (
                    <div className="mt-5 space-y-2.5 lg:mt-8">
                      <button
                        type="button"
                        disabled={submitting || !canSubmit}
                        onClick={() => void onStartOwner()}
                        className="w-full border-0 bg-[#1a1a1a] px-4 py-3.5 font-sans text-base text-white disabled:opacity-40"
                      >
                        {submitting ? 'Starting…' : 'Continue with DigiLocker'}
                      </button>
                      <button
                        type="button"
                        disabled={submitting || !canSubmit}
                        onClick={() => void onFinishOwner()}
                        className="w-full border border-[#ddd] bg-white px-4 py-3.5 font-sans text-base text-[#1a1a1a] disabled:opacity-40"
                      >
                        I finished DigiLocker — continue
                      </button>
                      <p className="m-0 font-sans text-xs leading-relaxed text-[#666]">
                        DigiLocker mein Aadhaar linked hona chahiye, aur consent screen pe Aadhaar/PAN
                        Allow karo. FinderB files store nahi karta — sirf verified name save hota hai.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-2.5 lg:mt-8 lg:space-y-3">
                      {path === 'manual_only' ? (
                        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-relaxed text-amber-950">
                          Partnerships, LLPs, and other structures cannot get an automatic public
                          tick. Owner DigiLocker is complete — contact support, or an admin can mark
                          the business verified after a check. You may still save a GSTIN below.
                        </p>
                      ) : null}
                      {checks.map((id) => {
                        const check = CHECK_META[id];
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => goMethod(id)}
                            className="flex w-full items-center justify-between rounded-xl border border-[#e5e5e5] bg-white px-4 py-3.5 text-left font-sans text-base text-[#1a1a1a] hover:border-[#999] lg:rounded-none lg:border-[#ddd] lg:py-4"
                          >
                            <span>{check.label}</span>
                            <span className="text-[#999]">→</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {error && step === 1 ? (
                    <p className="mt-4 font-sans text-sm text-[#b42318]">{error}</p>
                  ) : null}
                </div>
              ) : null}

              {step === 2 && selected && method ? (
                <form onSubmit={onSubmit} className="mt-5 lg:mt-10">
                  <p className="m-0 font-sans text-base text-[#1a1a1a]">{selected.title}</p>
                  <p className="mt-1 font-sans text-sm leading-relaxed text-[#666] lg:mt-2">
                    {selected.hint}
                  </p>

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
                      : method === 'gstin'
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
                      <p className="m-0 font-sans text-sm text-[#666]">Name on record</p>
                      <p className="mt-1 font-sans text-base text-[#1a1a1a]">
                        {mismatch.registeredName}
                      </p>
                    </div>
                  ) : null}

                  {resultOk && record ? (
                    <div className="mt-8 space-y-3 border-t border-[#eee] pt-6">
                      <div className="flex justify-between gap-4 font-sans text-sm">
                        <span className="text-[#666]">Owner</span>
                        <span className="text-right text-[#1a1a1a]">
                          {ownerVerified(record.ownerKycStatus)
                            ? record.ownerKycName || 'Verified'
                            : 'Not verified'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 font-sans text-sm">
                        <span className="text-[#666]">Business</span>
                        <span className="text-[#1a1a1a]">
                          {verified(record.kycStatus) ? 'Verified' : 'Not verified'}
                        </span>
                      </div>
                      {record.kycLegalName ? (
                        <div className="flex justify-between gap-4 font-sans text-sm">
                          <span className="text-[#666]">Registered name</span>
                          <span className="text-right text-[#1a1a1a]">{record.kycLegalName}</span>
                        </div>
                      ) : null}
                      {record.cinNumber ? (
                        <div className="flex justify-between gap-4 font-sans text-sm">
                          <span className="text-[#666]">CIN</span>
                          <span className="text-[#1a1a1a]">{record.cinNumber}</span>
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
                            setStep(ownerPhase ? 1 : 2);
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
                          setStep(ownerPhase || !method ? 1 : 2);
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
                        Back to verification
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
