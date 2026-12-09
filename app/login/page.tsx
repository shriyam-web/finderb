'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { getSafeRedirectPath } from '@/lib/authRedirect';
import { useRouter, useSearchParams } from 'next/navigation';
import { confirmBusinessLoginTwoFactor, loginBusiness } from '@/app/actions/business';
import { markLoginRole } from '@/lib/loginRoleToast';
import { withLoginRole } from '@/lib/loginRole';
import UserAuthShell, { UserAuthTrustRow } from '@/components/auth/UserAuthShell';
import AuthIntentModal from '@/components/auth/AuthIntentModal';
import SocialAuthButtons from '@/components/auth/SocialAuthButtons';
import AuthRedirectScreen from '@/components/auth/AuthRedirectScreen';
import { useAlreadyLoggedInRedirect } from '@/hooks/useAlreadyLoggedInRedirect';

function LoginContent() {
  const router = useRouter();
  const [socialError, setSocialError] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [ticket, setTicket] = useState('');
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const searchParams = useSearchParams();
  const redirectTo = getSafeRedirectPath(searchParams.get('redirect'));
  const authRedirect = useAlreadyLoggedInRedirect({
    kind: 'user',
    redirectTo,
  });
  const oauthError = searchParams.get('error');
  const queryError = oauthError
    ? decodeURIComponent(oauthError.replace(/\+/g, ' '))
    : '';
  const error = socialError || queryError;
  const suggestedLoginPath = searchParams.get('suggested') || '';
  const success =
    searchParams.get('welcome') === '1'
      ? 'Welcome to FinderB! Your account is ready.'
      : searchParams.get('signup') === 'success'
        ? 'Account created. Sign in to continue.'
        : '';

  const openBusiness = (businessId?: string) => {
    const params = new URLSearchParams();
    if (businessId) params.set('id', businessId);
    const qs = params.toString();
    const destination = withLoginRole(
      qs ? `/business/dashboard?${qs}` : '/business/dashboard',
      'business',
    );
    markLoginRole('business');
    window.dispatchEvent(new CustomEvent('finderb-session-change', { detail: { type: 'business' } }));
    router.refresh();
    router.replace(destination);
  };

  const handleBusinessLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!identifier.trim() || !password) {
      setSocialError('Enter the email or mobile number and password for your business.');
      return;
    }
    setSubmitting(true);
    setSocialError('');
    try {
      const result = await loginBusiness(identifier.trim(), password);
      if (result.success && result.twoFactorRequired && result.ticket) {
        setTicket(result.ticket);
        setNotice(result.message || 'Enter the 6-digit code sent to your email.');
        return;
      }
      if (result.success) {
        openBusiness(result.businessId);
        return;
      }
      setSocialError(result.error || 'Could not sign in.');
    } catch {
      setSocialError('Could not sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBusinessCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ticket || code.trim().length < 6) {
      setSocialError('Enter the 6-digit code from your email.');
      return;
    }
    setSubmitting(true);
    setSocialError('');
    try {
      const result = await confirmBusinessLoginTwoFactor(ticket, code.trim());
      if (result.success) {
        openBusiness(result.businessId);
        return;
      }
      setSocialError(result.error || 'That code did not work.');
    } catch {
      setSocialError('Could not confirm the code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authRedirect.status === 'checking') {
    return <LoginFallback />;
  }

  if (authRedirect.status === 'redirecting') {
    return <AuthRedirectScreen message={authRedirect.message} />;
  }

  return (
    <>
    <AuthIntentModal mode="login" />
    <UserAuthShell
      mode="login"
      footer={
        <div className="space-y-4 border-t border-slate-100 pt-6">
          <p className="text-center text-sm text-slate-500">
            New here?{' '}
            <Link
              href={redirectTo !== '/dashboard' ? `/signup?redirect=${encodeURIComponent(redirectTo)}` : '/signup'}
              className="font-semibold text-[#215481] transition-colors hover:text-[#1a4367]"
            >
              Create an account
            </Link>
          </p>
          <p className="text-center text-sm text-slate-500">
            Own a business?{' '}
            <Link
              href="/business/login"
              className="font-semibold text-[#215481] transition-colors hover:text-[#1a4367]"
            >
              Partner sign in
            </Link>
          </p>
          <UserAuthTrustRow />
        </div>
      }
    >
      <div className="mb-7">
        <h2 className="text-2xl font-bold tracking-tight text-[#0f273b]">Sign in</h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Continue with Google, Truecaller, or WhatsApp.
        </p>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50/90 px-3.5 py-3 text-sm text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <div>
            <p>{error}</p>
            {suggestedLoginPath && (
              <Link
                href={suggestedLoginPath}
                className="mt-2 inline-flex font-semibold text-[#2563eb] underline-offset-2 hover:underline"
              >
                Go to the correct sign-in page
              </Link>
            )}
          </div>
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/90 px-3.5 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <SocialAuthButtons mode="login" redirectPath={redirectTo} onError={setSocialError} />

      <div className="my-5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wide text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        Business email or mobile
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      {notice ? <p className="mb-3 text-sm text-slate-600">{notice}</p> : null}

      {ticket ? (
        <form onSubmit={handleBusinessCode} className="space-y-3">
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-[#215481]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#215481] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting ? 'Checking…' : 'Open my business'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleBusinessLogin} className="space-y-3">
          <input
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            autoComplete="username"
            placeholder="Work email or mobile number"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-[#215481]"
          />
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            autoComplete="current-password"
            placeholder="Password"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-[#215481]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#0f273b] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Open my business'}
          </button>
        </form>
      )}

      <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-400">
        By continuing, you agree to FinderB&apos;s{' '}
        <Link href="/terms" className="underline underline-offset-2 hover:text-slate-600">
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-slate-600">
          Privacy Policy
        </Link>
        .
      </p>
    </UserAuthShell>
    </>
  );
}

function LoginFallback() {
  return (
    <div className="flex min-h-[calc(100dvh-5rem-6.75rem)] items-center justify-center bg-[#eef3f9] pt-24 lg:min-h-[calc(100dvh-5rem)]">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#215481] border-t-transparent" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginContent />
    </Suspense>
  );
}
