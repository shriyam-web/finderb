'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { otpSendLabel, otpWaitMessage } from '@/hooks/useOtpCooldown';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Mail,
  MapPin,
  User,
  X,
} from 'lucide-react';
import { SearchableSelect, type SelectOption } from '@/components/SearchableSelect';
import { MerchantAuthMain, MerchantAuthPage } from '@/components/business/MerchantAuthShell';
import MerchantRechargeButton from '@/components/business/MerchantRechargeButton';
import type { BillingCycle } from '@/lib/razorpay/plans';
import { IndiaPhonePrefix } from '@/components/IndiaPhonePrefix';
import { formatIndianMobileDisplay } from '@/lib/indianPhone';
import {
  MerchantAuthField,
  MerchantAuthFormHeader,
  MerchantAuthSubmitButton,
} from '@/components/business/MerchantAuthForm';
import MerchantPasswordField from '@/components/business/MerchantPasswordField';
import OtpCodeBoxes from '@/components/auth/OtpCodeBoxes';
import RegisterMapPin, { type RegisterPin } from '@/components/business/RegisterMapPin';
import RegisterPhotos from '@/components/business/RegisterPhotos';
import { MerchantFieldError, MerchantFormBanner } from '@/components/business/MerchantFieldError';
import type { RegistrationFieldErrors } from '@/lib/merchantRegistrationValidation';
import {
  BUSINESS_ENTITY_TYPES,
  KYC_AUTHENTIC_NAME_HINT,
} from '@/lib/businessEntityType';

type FormData = {
  fullName: string;
  email: string;
  workEmail: string;
  password: string;
  confirmPassword: string;
  businessName: string;
  displayName: string;
  entityType: string;
  category: string;
  categoryId: string;
  subcategory: string;
  subcategoryId: string;
  nestedSubcategoryId: string;
  location: string;
  city: string;
  cityCode: string;
  state: string;
  stateCode: string;
  country: string;
  countryCode: string;
  publicPhone: string;
  addressLine1: string;
  addressLine2: string;
  building: string;
  street: string;
  landmark: string;
  postalPin: string;
};

type BusinessRegisterWizardProps = {
  step: number;
  stepLabels: string[];
  loading: boolean;
  mobile: string;
  formData: FormData;
  fieldErrors: RegistrationFieldErrors;
  onFormChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  onFormPatch: (patch: Partial<FormData>) => void;
  categoryOptions: SelectOption[];
  subcategoryOptions: SelectOption[];
  nestedSubcategoryOptions?: SelectOption[];
  loadingSubcategories: boolean;
  loadingNestedSubcategories?: boolean;
  showSubcategory: boolean;
  showNestedSubcategory?: boolean;
  onCategoryChange: (categoryId: string) => void;
  onSubcategoryChange: (subcategoryId: string) => void;
  onNestedSubcategoryChange?: (nestedSubcategoryId: string) => void;
  categoryLabel?: string;
  subcategoryLabel?: string;
  nestedSubcategoryLabel?: string;
  countryOptions: SelectOption[];
  stateOptions: SelectOption[];
  cityOptions: SelectOption[];
  mapPin: RegisterPin | null;
  onMapPinChange: (pin: RegisterPin | null) => void;
  onGpsLocated?: (coords: { latitude: number; longitude: number }) => void;
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  registeredBusiness: {
    id: string;
    registrationNumber: string;
    businessName?: string;
    fullName?: string;
    email?: string;
    mobile?: string;
  } | null;
  selectedPlan?: string;
  billingCycle?: BillingCycle;
  contactEmail?: string;
  contactName?: string;
  onPaymentSuccess?: () => void;
  onBack: () => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  emailOtpCode: string;
  onEmailOtpCodeChange: (value: string) => void;
  emailVerified: boolean;
  emailOtpSending: boolean;
  emailOtpVerifying: boolean;
  emailOtpHint?: string;
  emailOtpSent?: boolean;
  emailOtpWait?: number;
  onSendEmailOtp: () => void;
  onVerifyEmailOtp: (value?: string) => void;
  mobileOtp: MobileOtpState;
  whatsappNumber: string;
  onWhatsappChange: (digits: string) => void;
  useMobileForWhatsApp: boolean;
  onUseMobileForWhatsAppChange: (same: boolean) => void;
  whatsappOtp: MobileOtpState;
};

type MobileOtpState = {
  verified: boolean;
  sent: boolean;
  wait: number;
  sending: boolean;
  verifying: boolean;
  code: string;
  onCodeChange: (value: string) => void;
  onSend: () => void;
  onVerify: (value?: string) => void;
};

function MerchantRegisterStepBar({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <nav aria-label="Registration progress" className="mb-8">
      <ol className="flex items-center">
        {steps.map((label, i) => {
          const num = i + 1;
          const done = current > num;
          const active = current === num;
          return (
            <li key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    done
                      ? 'bg-emerald-500 text-white'
                      : active
                        ? 'bg-[#153551] text-white'
                        : 'border-2 border-[#cfd8e3] bg-white text-[#64748b]'
                  }`}
                >
                  {done ? <CheckCircle2 size={17} strokeWidth={2.5} /> : num}
                </span>
                <span
                  className={`hidden max-w-[5.5rem] text-center text-[11px] font-semibold leading-tight sm:block ${
                    active ? 'text-[#153551]' : 'text-[#64748b]'
                  }`}
                >
                  {label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`mx-2 mb-5 hidden h-0.5 flex-1 sm:block ${done ? 'bg-emerald-400' : 'bg-[#e8edf2]'}`}
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm font-semibold text-[#153551] sm:hidden">{steps[current - 1]}</p>
    </nav>
  );
}

export default function BusinessRegisterWizard({
  step,
  stepLabels,
  loading,
  mobile,
  formData,
  fieldErrors,
  onFormChange,
  onFormPatch,
  categoryOptions,
  subcategoryOptions,
  nestedSubcategoryOptions = [],
  loadingSubcategories,
  loadingNestedSubcategories = false,
  showSubcategory,
  showNestedSubcategory = false,
  onCategoryChange,
  onSubcategoryChange,
  onNestedSubcategoryChange,
  categoryLabel = 'Category',
  subcategoryLabel = 'Category',
  nestedSubcategoryLabel = 'Subcategory',
  countryOptions: _countryOptions,
  stateOptions,
  cityOptions,
  mapPin,
  onMapPinChange,
  onGpsLocated,
  photos,
  onPhotosChange,
  registeredBusiness,
  selectedPlan = 'free',
  billingCycle = 'monthly',
  contactEmail = '',
  contactName = '',
  onPaymentSuccess,
  onBack,
  onClose,
  onPrev,
  onNext,
  emailOtpCode,
  onEmailOtpCodeChange,
  emailVerified,
  emailOtpSending,
  emailOtpVerifying,
  emailOtpHint,
  emailOtpSent = false,
  emailOtpWait = 0,
  onSendEmailOtp,
  onVerifyEmailOtp,
  mobileOtp,
  whatsappNumber,
  onWhatsappChange,
  useMobileForWhatsApp,
  onUseMobileForWhatsAppChange,
  whatsappOtp,
}: BusinessRegisterWizardProps) {
  const [accuracyAccepted, setAccuracyAccepted] = useState(false);
  const [accuracyError, setAccuracyError] = useState('');
  const [customDisplayName, setCustomDisplayName] = useState(
    Boolean(formData.displayName && formData.displayName !== formData.businessName),
  );
  const passwordsMatch =
    Boolean(formData.password) && formData.password === formData.confirmPassword;
  const [ctaMounted, setCtaMounted] = useState(false);

  useEffect(() => {
    setCtaMounted(true);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [step]);

  const ctaBar = (
    <>
      <div className="register-cta-fade" aria-hidden />
      <div className="fixed inset-x-4 bottom-[calc(6.75rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto flex max-w-2xl flex-col-reverse gap-2 lg:bottom-6 lg:flex-row lg:items-center lg:justify-between">
        {step === 1 || step === 4 ? null : (
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-[#3d4f63] transition-colors hover:text-[#153551]"
          >
            <ChevronLeft size={16} />
            Back
          </button>
        )}
        <MerchantAuthSubmitButton
          type="button"
          tone="go"
          onClick={() => {
            if (step === 3 && !accuracyAccepted) {
              setAccuracyError('Confirm that these particulars are accurate before submitting.');
              return;
            }
            onNext();
          }}
          disabled={loading}
          loading={loading}
        >
          {step === 4 ? 'Go to dashboard' : step === 3 ? 'Submit listing' : 'Continue'}
        </MerchantAuthSubmitButton>
      </div>
    </>
  );

  return (
    <MerchantAuthPage>
      <section className="register-hero relative pb-16 sm:pb-20">
        <div className="register-hero-bg pointer-events-none absolute inset-0" aria-hidden />

        <MerchantAuthMain className="relative z-10">
          <div className="mb-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#153551] transition-colors hover:text-[#215481]"
            >
              <ChevronLeft size={16} />
              Back
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-[#64748b] transition-colors hover:bg-white/80 hover:text-[#153551]"
              aria-label="Close registration"
            >
              <X size={18} />
            </button>
          </div>

          <div className="relative mx-auto max-w-2xl pb-[13.5rem] lg:pb-28">
            <MerchantRegisterStepBar steps={stepLabels} current={step} />

            {loading && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl bg-white/90 backdrop-blur-sm">
                <div className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-[#153551] border-t-transparent" />
                <p className="text-sm font-medium text-[#3d4f63]">Creating your listing…</p>
              </div>
            )}

            <div className={step === 1 ? 'space-y-6' : 'hidden'} aria-hidden={step !== 1}>
                <MerchantAuthFormHeader
                  title="Verify your details"
                  subtitle="Confirm the owner mobile, WhatsApp, and email first."
                />
                <MerchantFormBanner message={fieldErrors._form} />
                <div className="space-y-3.5">
                  <MerchantAuthField
                    id="fullName"
                    label="Owner full name"
                    value={formData.fullName}
                    onChange={(v) => onFormPatch({ fullName: v })}
                    placeholder="Your full name (for account & owner records)"
                    icon={User}
                    autoComplete="name"
                    error={fieldErrors.fullName}
                  />
                  <p className="-mt-2 text-xs leading-relaxed text-[#64748b]">
                    {KYC_AUTHENTIC_NAME_HINT}
                  </p>
                  <div id="field-mobile" className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <label className="merchant-auth-label">
                        {mobileOtp.verified ? 'Verified mobile' : 'Mobile number'}
                      </label>
                      {mobileOtp.verified ? null : (
                        <button
                          type="button"
                          onClick={onBack}
                          className="text-xs font-semibold text-[#215481] hover:underline"
                        >
                          Change number
                        </button>
                      )}
                    </div>
                    <div
                      className={`merchant-auth-phone-field merchant-auth-input-wrap relative flex items-stretch ${
                        mobileOtp.verified ? 'merchant-auth-phone-field-verified' : ''
                      }`}
                    >
                      <IndiaPhonePrefix variant="merchant" />
                      <input
                        readOnly
                        disabled
                        value={formatIndianMobileDisplay(mobile)}
                        className="min-w-0 flex-1 bg-transparent px-0 py-2.5 text-[16px] font-semibold tabular-nums text-[#0f273b]"
                      />
                      {mobileOtp.verified ? (
                        <CheckCircle2
                          className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-emerald-500"
                          size={18}
                          strokeWidth={2.5}
                        />
                      ) : (
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={mobileOtp.onSend}
                            disabled={mobileOtp.sending || mobileOtp.wait > 0}
                            className="h-8 min-w-[4.6rem] rounded-lg bg-[#128C7E] px-2 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {mobileOtp.sending
                              ? 'Sending…'
                              : otpSendLabel(mobileOtp.sent, mobileOtp.wait > 0, mobileOtp.wait)}
                          </button>
                        </div>
                      )}
                    </div>
                    {mobileOtp.verified ? (
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <CheckCircle2 size={14} strokeWidth={2.5} />
                        Mobile verified on WhatsApp
                      </p>
                    ) : mobileOtp.sent ? (
                      <div className="space-y-3 rounded-2xl border border-[#d7e2ee] bg-[#f7fafc] p-4">
                        <p className="text-center text-[13px] leading-relaxed text-[#475569]">
                          OTP has been sent to the WhatsApp account linked to{' '}
                          <span className="whitespace-nowrap font-semibold text-[#0f273b]">
                            +91 {formatIndianMobileDisplay(mobile)}
                          </span>
                        </p>
                        <OtpCodeBoxes
                          value={mobileOtp.code}
                          onChange={mobileOtp.onCodeChange}
                          onComplete={(value) => mobileOtp.onVerify(value)}
                          disabled={mobileOtp.verifying}
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => mobileOtp.onVerify()}
                          disabled={mobileOtp.verifying || mobileOtp.code.length !== 6}
                          className="w-full rounded-xl bg-[#128C7E] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f7a6e] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {mobileOtp.verifying ? 'Verifying…' : 'Verify mobile'}
                        </button>
                      </div>
                    ) : (
                      <p className="text-[13px] leading-relaxed text-[#64748b]">
                        We send a 6-digit code to WhatsApp as soon as the number looks valid. You can also tap Send OTP.
                      </p>
                    )}
                    {mobileOtp.wait > 0 && !mobileOtp.verified && !mobileOtp.sent ? (
                      <p className="text-[13px] leading-relaxed text-[#9a3412]">{otpWaitMessage(mobileOtp.wait)}</p>
                    ) : null}
                    <MerchantFieldError message={fieldErrors.mobile} />
                  </div>
                <div id="field-whatsappNumber" className="space-y-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={!useMobileForWhatsApp}
                      onClick={() => onUseMobileForWhatsAppChange(!useMobileForWhatsApp)}
                      className="flex items-start gap-2.5 text-left"
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 text-[11px] font-bold ${
                          !useMobileForWhatsApp
                            ? 'border-[#153551] bg-[#153551] text-white'
                            : 'border-[#cfd8e3] bg-white text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span className="text-[13px] font-medium leading-5 text-[#334155]">
                        I have a different WhatsApp number
                      </span>
                    </button>
                    <div className="flex items-center justify-between gap-3">
                      <label className="merchant-auth-label">
                        {whatsappOtp.verified ? 'Verified WhatsApp' : 'WhatsApp number'}
                      </label>
                    </div>
                    <div
                      className={`merchant-auth-phone-field merchant-auth-input-wrap relative flex items-stretch ${
                        whatsappOtp.verified
                          ? 'merchant-auth-phone-field-verified'
                          : useMobileForWhatsApp
                            ? 'opacity-80'
                            : ''
                      }`}
                    >
                      <IndiaPhonePrefix variant="merchant" />
                      <input
                        id="whatsappNumber"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        disabled={useMobileForWhatsApp || whatsappOtp.verified}
                        value={formatIndianMobileDisplay(
                          useMobileForWhatsApp ? mobile : whatsappNumber,
                        )}
                        onChange={(e) => onWhatsappChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="WhatsApp number"
                        className="min-w-0 flex-1 bg-transparent px-0 py-2.5 text-[16px] font-semibold tabular-nums text-[#0f273b] outline-none placeholder:font-normal placeholder:text-[#94a3b8] disabled:cursor-not-allowed"
                      />
                      {whatsappOtp.verified ? (
                        <CheckCircle2
                          className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-emerald-500"
                          size={18}
                          strokeWidth={2.5}
                        />
                      ) : useMobileForWhatsApp ? null : (
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={whatsappOtp.onSend}
                            disabled={
                              whatsappOtp.sending ||
                              whatsappOtp.wait > 0 ||
                              whatsappNumber.replace(/\D/g, '').length !== 10
                            }
                            className="h-8 min-w-[4.6rem] rounded-lg bg-[#128C7E] px-2 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {whatsappOtp.sending
                              ? 'Sending…'
                              : otpSendLabel(whatsappOtp.sent, whatsappOtp.wait > 0, whatsappOtp.wait)}
                          </button>
                        </div>
                      )}
                    </div>
                    {whatsappOtp.verified ? (
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <CheckCircle2 size={14} strokeWidth={2.5} />
                        {useMobileForWhatsApp
                          ? 'This verified mobile will be used as your WhatsApp number.'
                          : 'WhatsApp number verified.'}
                      </p>
                    ) : useMobileForWhatsApp ? (
                      <p className="text-[13px] leading-relaxed text-[#64748b]">
                        {mobileOtp.verified
                          ? 'This verified mobile will be used as your WhatsApp number.'
                          : 'Verify your mobile first. We will use it as your WhatsApp number.'}
                      </p>
                    ) : whatsappOtp.sent ? (
                      <div className="space-y-3 rounded-2xl border border-[#d7e2ee] bg-[#f7fafc] p-4">
                        <p className="text-center text-[13px] leading-relaxed text-[#475569]">
                          OTP has been sent to the WhatsApp account linked to{' '}
                          <span className="whitespace-nowrap font-semibold text-[#0f273b]">
                            +91 {formatIndianMobileDisplay(whatsappNumber)}
                          </span>
                        </p>
                        <OtpCodeBoxes
                          value={whatsappOtp.code}
                          onChange={whatsappOtp.onCodeChange}
                          onComplete={(value) => whatsappOtp.onVerify(value)}
                          disabled={whatsappOtp.verifying}
                          autoFocus={!mobileOtp.sent || mobileOtp.verified}
                        />
                        <button
                          type="button"
                          onClick={() => whatsappOtp.onVerify()}
                          disabled={whatsappOtp.verifying || whatsappOtp.code.length !== 6}
                          className="w-full rounded-xl bg-[#128C7E] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f7a6e] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {whatsappOtp.verifying ? 'Verifying…' : 'Verify WhatsApp'}
                        </button>
                      </div>
                    ) : (
                      <p className="text-[13px] leading-relaxed text-[#64748b]">
                        Customers will message this number. Tap Send OTP to confirm it on WhatsApp.
                      </p>
                    )}
                    {whatsappOtp.wait > 0 && !whatsappOtp.verified && !whatsappOtp.sent ? (
                      <p className="text-[13px] leading-relaxed text-[#9a3412]">{otpWaitMessage(whatsappOtp.wait)}</p>
                    ) : null}
                    <MerchantFieldError message={fieldErrors.whatsappNumber} />
                  </div>
                  <MerchantAuthField
                    id="email"
                    label="Email"
                    type="email"
                    value={formData.email}
                    onChange={(v) => onFormPatch({ email: v })}
                    placeholder="you@business.com"
                    icon={Mail}
                    autoComplete="email"
                    error={fieldErrors.email}
                    endAction={
                      emailVerified ? undefined : (
                        <button
                          type="button"
                          onClick={onSendEmailOtp}
                          disabled={emailOtpSending || emailOtpWait > 0 || !formData.email.trim()}
                          className="h-8 min-w-[4.6rem] rounded-lg bg-[#153551] px-2 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {emailOtpSending
                            ? 'Sending…'
                            : otpSendLabel(emailOtpSent, emailOtpWait > 0, emailOtpWait)}
                        </button>
                      )
                    }
                  />
                  {emailVerified ? (
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                      <CheckCircle2 size={14} strokeWidth={2.5} />
                      Email verified
                    </p>
                  ) : emailOtpWait > 0 && !emailOtpSent ? (
                    <p className="text-[13px] leading-relaxed text-[#9a3412]">{otpWaitMessage(emailOtpWait)}</p>
                  ) : emailOtpSent ? (
                    <div
                      id="field-emailOtp"
                      className="space-y-3 rounded-2xl border border-[#d7e2ee] bg-[#f7fafc] p-4"
                    >
                      <p className="text-center text-[13px] leading-relaxed text-[#475569]">
                        Enter the 6-digit code sent to{' '}
                        <span className="break-all font-semibold text-[#0f273b]">
                          {formData.email.trim()}
                        </span>
                      </p>
                      <OtpCodeBoxes
                        value={emailOtpCode}
                        onChange={onEmailOtpCodeChange}
                        onComplete={(value) => onVerifyEmailOtp(value)}
                        disabled={emailOtpVerifying}
                        tone="neutral"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => onVerifyEmailOtp()}
                        disabled={emailOtpVerifying || emailOtpCode.length !== 6}
                        className="w-full rounded-xl bg-[#153551] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f2840] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {emailOtpVerifying ? 'Verifying…' : 'Verify email'}
                      </button>
                      {emailOtpHint ? (
                        <p className="text-center text-[13px] font-medium text-emerald-700">{emailOtpHint}</p>
                      ) : null}
                      <MerchantFieldError message={fieldErrors.emailOtp} />
                    </div>
                  ) : (
                    <>
                      <p className="text-[13px] leading-relaxed text-[#64748b]">
                        We send a 6-digit code as soon as the email looks valid. You can also tap Send OTP.
                      </p>
                      <MerchantFieldError message={fieldErrors.emailOtp} />
                    </>
                  )}
                  <MerchantPasswordField
                    id="password"
                    label="Create password"
                    value={formData.password}
                    onChange={(v) => onFormPatch({ password: v })}
                    error={fieldErrors.password}
                  />
                  <MerchantPasswordField
                    id="confirmPassword"
                    label="Confirm password"
                    value={formData.confirmPassword}
                    onChange={(v) => onFormPatch({ confirmPassword: v })}
                    error={fieldErrors.confirmPassword}
                    showStrength={false}
                  />
                  {formData.confirmPassword ? (
                    <p className={`text-xs font-semibold ${passwordsMatch ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {passwordsMatch ? 'Passwords match' : 'Passwords do not match yet.'}
                    </p>
                  ) : null}
                </div>
            </div>

            <div className={step === 2 ? 'space-y-6' : 'hidden'} aria-hidden={step !== 2}>
                <MerchantAuthFormHeader
                  title="Name the business"
                  subtitle="People search this name and category."
                />
                <MerchantFormBanner message={fieldErrors._form} />
                <div className="space-y-3.5">
                  <MerchantAuthField
                    id="businessName"
                    label="Legal business name"
                    value={formData.businessName}
                    onChange={(v) => {
                      const patch: Partial<FormData> = { businessName: v };
                      if (!customDisplayName) patch.displayName = v.slice(0, 50);
                      onFormPatch(patch);
                    }}
                    placeholder="As on registration / GST certificate"
                    icon={Building2}
                    maxLength={50}
                    error={fieldErrors.businessName}
                  />
                  <p className="-mt-2 text-xs leading-relaxed text-[#64748b]">
                    {KYC_AUTHENTIC_NAME_HINT} Changes later may need admin approval.
                  </p>
                  <SearchableSelect
                    tone="merchant"
                    id="entityType"
                    label="Business type"
                    options={BUSINESS_ENTITY_TYPES.map((type) => ({
                      value: type.id,
                      label: type.label,
                    }))}
                    value={formData.entityType}
                    onChange={(id) => onFormPatch({ entityType: id })}
                    placeholder="Select business type"
                    icon={<Building2 size={17} />}
                    error={fieldErrors.entityType}
                    searchable={false}
                  />
                  <div className="rounded-2xl border border-[#e8edf2] bg-[#f8fafc] px-3.5 py-3">
                    <p className="text-sm font-semibold text-[#153551]">Public name</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748b]">
                      Customers will see {formData.displayName.trim() || formData.businessName.trim() || 'your legal name'}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomDisplayName((open) => {
                          if (open) onFormPatch({ displayName: formData.businessName.slice(0, 50) });
                          return !open;
                        });
                      }}
                      className="mt-2 text-xs font-semibold text-[#215481] hover:underline"
                    >
                      {customDisplayName ? 'Use the legal name instead' : 'Use a different public name'}
                    </button>
                    {customDisplayName ? (
                      <div className="mt-3">
                        <MerchantAuthField
                          id="displayName"
                          label="Business display name"
                          value={formData.displayName}
                          onChange={(v) => onFormPatch({ displayName: v })}
                          placeholder="Name shown on your public profile"
                          icon={Building2}
                          maxLength={50}
                          error={fieldErrors.displayName}
                        />
                      </div>
                    ) : null}
                  </div>
                  <SearchableSelect
                    tone="merchant"
                    id="categoryId"
                    label={categoryLabel}
                    options={categoryOptions}
                    value={formData.categoryId}
                    onChange={onCategoryChange}
                    placeholder="Search, like gym or salon"
                    icon={<Briefcase size={17} />}
                    error={fieldErrors.categoryId}
                  />
                  {showSubcategory && (
                    <SearchableSelect
                      tone="merchant"
                      id="subcategoryId"
                      label={subcategoryLabel}
                      options={subcategoryOptions}
                      value={formData.subcategoryId}
                      onChange={onSubcategoryChange}
                      placeholder={loadingSubcategories ? 'Loading…' : `Select ${subcategoryLabel.toLowerCase()}`}
                      icon={<Briefcase size={17} />}
                      disabled={!formData.categoryId || loadingSubcategories}
                      loading={loadingSubcategories}
                      error={fieldErrors.subcategoryId}
                    />
                  )}
                  {showNestedSubcategory && (
                    <SearchableSelect
                      tone="merchant"
                      id="nestedSubcategoryId"
                      label={nestedSubcategoryLabel}
                      options={nestedSubcategoryOptions}
                      value={formData.nestedSubcategoryId}
                      onChange={(id) => onNestedSubcategoryChange?.(id)}
                      placeholder={
                        loadingNestedSubcategories ? 'Loading subcategories…' : 'Select subcategory'
                      }
                      icon={<Briefcase size={17} />}
                      disabled={!formData.subcategoryId || loadingNestedSubcategories}
                      loading={loadingNestedSubcategories}
                      error={fieldErrors.nestedSubcategoryId}
                    />
                  )}
                </div>
            </div>

            <div className={step === 3 ? 'space-y-6' : 'hidden'} aria-hidden={step !== 3}>
                <MerchantAuthFormHeader
                  title="Where is it?"
                  subtitle="Add the address, set the shop on the map, and upload at least one photo."
                />
                <MerchantFormBanner message={fieldErrors._form} />
                <div className="space-y-3.5">
                  <MerchantAuthField
                    id="building"
                    label="Building"
                    value={formData.building}
                    onChange={(v) => onFormPatch({ building: v })}
                    placeholder="Building 12, 2nd floor"
                    icon={MapPin}
                    error={fieldErrors.building}
                  />
                  <MerchantAuthField
                    id="street"
                    label="Street and area"
                    value={formData.street}
                    onChange={(v) => onFormPatch({ street: v })}
                    placeholder="MG Road, Indiranagar"
                    icon={MapPin}
                    error={fieldErrors.street}
                  />
                  <MerchantAuthField
                    id="landmark"
                    label="Landmark"
                    value={formData.landmark}
                    onChange={(v) => onFormPatch({ landmark: v })}
                    placeholder="Near Metro station"
                    icon={MapPin}
                    error={fieldErrors.landmark}
                  />
                  <MerchantAuthField
                    id="postalPin"
                    label="PIN code"
                    value={formData.postalPin}
                    onChange={(v) => onFormPatch({ postalPin: v.replace(/\D/g, '').slice(0, 6) })}
                    placeholder="560038"
                    icon={MapPin}
                    error={fieldErrors.postalPin}
                  />
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    <div id="field-country">
                      <p className="merchant-auth-label">Country</p>
                      <div className="merchant-auth-field flex min-h-[42px] items-center py-2.5 text-[15px] font-semibold text-[#0f273b]">
                        India
                      </div>
                      <MerchantFieldError message={fieldErrors.country} />
                    </div>
                    <SearchableSelect
                      tone="merchant"
                      id="state"
                      label="State"
                      options={stateOptions}
                      value={formData.stateCode}
                      onChange={(val) => {
                        const stateName = stateOptions.find((s) => s.value === val)?.label || '';
                        onFormPatch({ stateCode: val, state: stateName, city: '' });
                      }}
                      placeholder="Select state"
                      icon={<MapPin size={17} />}
                      disabled={!formData.countryCode}
                      error={fieldErrors.state}
                    />
                    <SearchableSelect
                      tone="merchant"
                      id="city"
                      label="City"
                      options={cityOptions}
                      value={formData.city}
                      onChange={(val) => onFormPatch({ city: val })}
                      placeholder="Select city"
                      icon={<Building2 size={17} />}
                      disabled={!formData.stateCode}
                      error={fieldErrors.city}
                    />
                  </div>
                  <RegisterMapPin
                    city={formData.city}
                    state={formData.state}
                    country={formData.country}
                    pin={mapPin}
                    onChange={onMapPinChange}
                    onGpsLocated={onGpsLocated}
                    error={fieldErrors.mapPin}
                    active={step === 3}
                    addressQuery={[formData.building, formData.street, formData.landmark, formData.postalPin]
                      .map((part) => part.trim())
                      .filter(Boolean)
                      .join(', ')}
                  />
                  <RegisterPhotos
                    photos={photos}
                    onChange={onPhotosChange}
                    error={fieldErrors.photos}
                  />
                  <div className="rounded-2xl border border-[#e8edf2] bg-[#f8fafc] px-3.5 py-3">
                    <p className="text-sm font-semibold text-[#153551]">Display phone</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-[#0f273b]">
                      +91 {formatIndianMobileDisplay(formData.publicPhone || mobile)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748b]">
                      Customers will see the mobile number you verified.
                    </p>
                    <MerchantFieldError message={fieldErrors.publicPhone} />
                  </div>
                </div>
                <label className="mt-4 flex items-start gap-3 rounded-xl border border-[#e8edf2] bg-white px-3.5 py-3">
                  <input
                    type="checkbox"
                    checked={accuracyAccepted}
                    onChange={(event) => {
                      setAccuracyAccepted(event.target.checked);
                      if (event.target.checked) setAccuracyError('');
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#215481]"
                  />
                  <span className="text-xs leading-relaxed text-[#3d4f63]">
                    I confirm that the business particulars submitted here are true, complete, and not
                    misleading. I accept responsibility for their accuracy, and I agree that FinderB may
                    suspend or remove this listing if any particular is found to be false, incomplete, or
                    misleading.
                  </span>
                </label>
                {accuracyError ? <p className="mt-2 text-xs text-red-600">{accuracyError}</p> : null}
            </div>

            {step === 4 && registeredBusiness && (
              <div className="space-y-8 py-4 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500 text-white">
                  <CheckCircle2 size={32} strokeWidth={2.25} />
                </div>
                <div>
                  <h2 className="merchant-auth-form-title text-center text-[1.5rem]">Registration complete</h2>
                  <p className="merchant-auth-form-subtitle mt-2 text-center">
                    Your business profile has been created. Save your ID below. FinderB reviews new
                    listings, usually within 24 hours. The listing stays hidden until it is approved.
                  </p>
                </div>
                <div className="mx-auto max-w-sm rounded-2xl border-2 border-[#dfe6ee] bg-white px-5 py-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748b]">Business ID</p>
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <span className="text-xl font-bold tracking-tight text-[#153551]">
                      {registeredBusiness.registrationNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(registeredBusiness.registrationNumber);
                        alert('Copied to clipboard');
                      }}
                      className="rounded-lg border-2 border-[#dfe6ee] bg-[#f8fafc] p-2 text-[#153551] transition-colors hover:border-[#153551]/30"
                      aria-label="Copy business ID"
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#64748b]">
                  You can complete KYC later from the dashboard. Photos and the map location you added
                  are already saved with this listing.
                </p>
                {selectedPlan !== 'free' && selectedPlan !== 'starter' && registeredBusiness?.id ? (
                  <div className="mx-auto max-w-sm rounded-2xl border-2 border-[#dfe6ee] bg-[#f8fafc] px-5 py-5 text-left">
                    <p className="text-sm font-semibold text-[#153551]">Activate your plan</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748b]">
                      Pay now to unlock leads, verified badge, and premium visibility on FinderB.
                    </p>
                    <MerchantRechargeButton
                      businessId={registeredBusiness.id}
                      businessName={registeredBusiness.businessName || formData.businessName}
                      fullName={contactName || registeredBusiness.fullName || formData.fullName}
                      email={contactEmail || registeredBusiness.email || formData.email}
                      mobile={registeredBusiness.mobile || mobile}
                      plan={selectedPlan}
                      billingCycle={billingCycle}
                      directCheckout
                      label="Pay now"
                      className="mt-4 w-full rounded-xl bg-[#153551] px-4 py-3 text-sm font-bold text-white hover:bg-[#215481] disabled:opacity-60"
                      onSuccess={onPaymentSuccess}
                      onError={(message) => alert(message)}
                    />
                    <p className="mt-3 text-center text-[11px] text-[#94a3b8]">
                      You can also pay later from your dashboard.
                    </p>
                  </div>
                ) : null}
              </div>
            )}

          </div>
        </MerchantAuthMain>
      </section>
      {ctaMounted ? createPortal(ctaBar, document.body) : ctaBar}
    </MerchantAuthPage>
  );
}
