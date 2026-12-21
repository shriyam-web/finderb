'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { confirmBusinessLoginTwoFactor, loginBusiness } from '@/app/actions/business';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthRedirectScreen from '@/components/auth/AuthRedirectScreen';
import SocialAuthButtons from '@/components/auth/SocialAuthButtons';
import { useAlreadyLoggedInRedirect } from '@/hooks/useAlreadyLoggedInRedirect';
import { MerchantAuthMain, MerchantAuthPage } from '@/components/business/MerchantAuthShell';
import {
  MerchantAuthField,
  MerchantAuthFormAltLink,
  MerchantAuthFormBody,
  MerchantAuthFormCard,
  MerchantAuthFormHeader,
  MerchantAuthSubmitButton,
} from '@/components/business/MerchantAuthForm';
import {
  hasCompletedBusinessOnboarding,
  markNewBusinessOnboarding,
} from '@/lib/businessOnboarding';
import { getSafeRedirectPath, isWebPayPath } from '@/lib/authRedirect';
import { markLoginRole } from '@/lib/loginRoleToast';
import { withLoginRole } from '@/lib/loginRole';

function supportLoginErrorMessage(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  if (value === 'support_token_missing') {
    return 'Support login link is missing or incomplete. Open the merchant panel again from FinderB Admin.';
  }
  if (value === 'support_session_expired') {
    return 'Support session expired after inactivity. Generate a new link from FinderB Admin.';
  }
  return value;
}

export default function BusinessLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ticket, setTicket] = useState('');
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [suggestedLoginPath, setSuggestedLoginPath] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedPayPath = isWebPayPath(getSafeRedirectPath(searchParams.get('redirect'), ''))
    ? getSafeRedirectPath(searchParams.get('redirect'), '')
    : '';
  const authRedirect = useAlreadyLoggedInRedirect({
    kind: 'business',
    redirectTo: requestedPayPath || undefined,
    message: requestedPayPath
      ? "You're already signed in. Opening payment in the browser…"
      : undefined,
  });

  useEffect(() => {
    const fromQuery = supportLoginErrorMessage(searchParams.get('error') || '');
    if (fromQuery) setError(fromQuery);
    const fromTicket = searchParams.get('ticket') || '';
    if (fromTicket) {
      setTicket(fromTicket);
      const mailed = searchParams.get('email') || '';
      setNotice(mailed ? `Enter the 6-digit code sent to ${mailed}.` : 'Enter the 6-digit code sent to your email.');
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Enter your email or mobile number and password');
      return;
    }

    setLoading(true);
    setError('');
    setSuggestedLoginPath('');

    try {
      const result = await loginBusiness(email, password);

      if (result.success && result.twoFactorRequired && result.ticket) {
        setTicket(result.ticket);
        setNotice(result.message || 'Enter the 6-digit code sent to your email.');
        return;
      }

      if (result.success) {
        const params = new URLSearchParams();
        if (result.businessId) params.set('id', result.businessId);

        // First login on this browser (self-serve or admin-created credentials)
        // gets the one-time welcome splash; later logins skip it.
        if (
          result.businessId &&
          !hasCompletedBusinessOnboarding(result.businessId)
        ) {
          markNewBusinessOnboarding();
          params.set('welcome', '1');
        }

        const qs = params.toString();
        const destination = withLoginRole(
          requestedPayPath || (qs ? `/business/dashboard?${qs}` : '/business/dashboard'),
          'business',
        );

        if (typeof window !== 'undefined') {
          markLoginRole('business');
          window.dispatchEvent(
            new CustomEvent('finderb-session-change', { detail: { type: 'business' } })
          );
        }

        router.refresh();
        router.replace(destination);
      } else {
        setError(result.error || 'Login failed');
        setSuggestedLoginPath(result.suggestedLoginPath || '');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const finishTwoFactor = async (event: React.FormEvent) => {
    event.preventDefault();
    if (code.trim().length < 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await confirmBusinessLoginTwoFactor(ticket, code.trim());
      if (!result.success) {
        setError(result.error || 'That code is incorrect or expired.');
        return;
      }
      const params = new URLSearchParams();
      if (result.businessId) params.set('id', result.businessId);
      if (result.businessId && !hasCompletedBusinessOnboarding(result.businessId)) {
        markNewBusinessOnboarding();
        params.set('welcome', '1');
      }
      const qs = params.toString();
      const destination = withLoginRole(
        requestedPayPath || (qs ? `/business/dashboard?${qs}` : '/business/dashboard'),
        'business',
      );
      if (typeof window !== 'undefined') {
        markLoginRole('business');
        window.dispatchEvent(new CustomEvent('finderb-session-change', { detail: { type: 'business' } }));
      }
      router.refresh();
      router.replace(destination);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not finish sign-in.');
    } finally {
      setLoading(false);
    }
  };

  if (authRedirect.status === 'checking') {
    return (
      <div className="flex min-h-[calc(100dvh-5rem)] items-center justify-center bg-[#eef3f9] pt-24">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#215481] border-t-transparent" />
      </div>
    );
  }

  if (authRedirect.status === 'redirecting') {
    return <AuthRedirectScreen message={authRedirect.message} />;
  }

  return (
    <MerchantAuthPage>
      <section className="register-hero relative overflow-hidden pb-16 sm:pb-20 lg:pb-24">
        <div className="register-hero-bg pointer-events-none absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute -left-32 top-20 h-96 w-96 rounded-full bg-[#f9b864]/15 blur-[100px]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#215481]/12 blur-[90px]"
          aria-hidden
        />

        <MerchantAuthMain className="relative z-10">
          <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[1fr_minmax(0,400px)] lg:items-start lg:gap-x-12 xl:grid-cols-[1.05fr_minmax(0,420px)] xl:gap-x-16">
            <div className="max-w-xl lg:col-start-1 lg:row-start-1">
              <h1 className="text-[2rem] font-extrabold leading-[1.1] tracking-tight text-[#0a1520] sm:text-4xl lg:text-[2.75rem]">
                Welcome back to your{' '}
                <span className="register-hero-headline-accent">partner dashboard</span>
              </h1>
              <p className="mt-5 hidden text-base leading-relaxed text-[#3d4f63] sm:text-lg lg:block">
                Manage your listing, respond to leads, track reviews, and complete verification —
                everything your business needs in one place.
              </p>

              <ul className="mt-8 hidden space-y-3.5 lg:block">
                {[
                  'Update listing, photos, and business hours',
                  'View and reply to customer enquiries',
                  'Track growth and complete KYC verification',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm font-medium text-[#3d4f63] sm:text-[15px]">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f9b864]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mx-auto w-full max-w-md lg:col-start-2 lg:row-start-1 lg:mx-0 lg:max-w-none lg:sticky lg:top-28">
              <MerchantAuthFormCard>
                <MerchantAuthFormHeader
                  title="Business sign in"
                  subtitle="Google, Truecaller, WhatsApp, or the email or mobile number from your business registration."
                  subtitleClassName="hidden lg:block"
                />
                <MerchantAuthFormBody>
                  <SocialAuthButtons
                    mode="login"
                    redirectPath={requestedPayPath || '/business/dashboard'}
                    onError={setError}
                  />
                  <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-normal text-slate-400">
                    <span className="h-px flex-1 bg-slate-200" />
                    or email / mobile
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>

                  {error && (
                    <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200/80 bg-red-50 px-4 py-3.5 text-sm text-red-700">
                      <AlertCircle size={18} className="mt-0.5 shrink-0" />
                      <div>
                        <p>{error}</p>
                        {suggestedLoginPath && (
                          <Link
                            href={suggestedLoginPath}
                            className="mt-2 inline-flex font-semibold text-[#215481] underline-offset-2 hover:underline"
                          >
                            Go to the correct sign-in page
                          </Link>
                        )}
                      </div>
                    </div>
                  )}

                  {ticket ? (
                    <form onSubmit={finishTwoFactor} className="space-y-4">
                      <p className="text-sm leading-relaxed text-[#3d4f63]">{notice}</p>
                      <MerchantAuthField
                        id="login-code"
                        label="Email code"
                        type="text"
                        value={code}
                        onChange={setCode}
                        placeholder="6-digit code"
                        icon={Mail}
                        autoComplete="one-time-code"
                      />
                      <MerchantAuthSubmitButton type="submit" loading={loading}>
                        Continue
                      </MerchantAuthSubmitButton>
                    </form>
                  ) : null}

                  <form onSubmit={handleLogin} className={ticket ? 'hidden' : 'space-y-4'}>
                    <MerchantAuthField
                      id="email"
                      label="Email or mobile number"
                      type="text"
                      value={email}
                      onChange={setEmail}
                      placeholder="Enter your email or phone"
                      icon={Mail}
                      autoComplete="username"
                    />

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label htmlFor="password" className="merchant-auth-label mb-0">
                          Password
                        </label>
                        <Link
                          href={
                            email.includes('@')
                              ? `/forgot-password?for=business&email=${encodeURIComponent(email.trim())}`
                              : '/forgot-password?for=business'
                          }
                          className="text-xs font-medium text-[#215481] hover:text-[#153551] hover:underline"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <MerchantAuthField
                        id="password"
                        label="Password"
                        hideLabel
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={setPassword}
                        placeholder="Your password"
                        icon={Lock}
                        autoComplete="current-password"
                        trailing={
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 transition-colors hover:text-[#153551]"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        }
                      />
                    </div>

                    <div className="pt-1">
                      <MerchantAuthSubmitButton type="submit" loading={loading}>
                        Sign in
                      </MerchantAuthSubmitButton>
                    </div>
                  </form>

                  <MerchantAuthFormAltLink
                    prompt="New to FinderB?"
                    href="/business/register"
                    linkText="Register your business"
                  />
                </MerchantAuthFormBody>
              </MerchantAuthFormCard>
            </div>
          </div>
        </MerchantAuthMain>
      </section>
    </MerchantAuthPage>
  );
}
