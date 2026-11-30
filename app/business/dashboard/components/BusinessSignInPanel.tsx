'use client';

import { useEffect, useRef, useState } from 'react';
import { HiOutlineEnvelope, HiOutlineLockClosed, HiOutlinePhone } from 'react-icons/hi2';
import { FaWhatsapp } from 'react-icons/fa';
import {
  confirmBusinessSignInPasswordOtp,
  getBusinessSignInSecurity,
  requestBusinessSignInPasswordOtp,
  saveBusinessSignInPassword,
  setBusinessSignInTwoFactor,
} from '@/app/actions/business';

type Security = {
  method: string;
  label: string;
  hasPassword: boolean;
  twoFactorEnabled: boolean;
  loginEmail: string;
  loginMobile: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  whatsappVerified: boolean;
};

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function MethodMark({ method }: { method: string }) {
  if (method === 'google') return <GoogleMark />;
  if (method === 'whatsapp') return <FaWhatsapp size={18} className="text-[#25D366]" aria-hidden />;
  if (method === 'truecaller') {
    return (
      <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#0074E8] text-white" aria-hidden>
        <HiOutlinePhone size={11} />
      </span>
    );
  }
  if (method === 'password') return <HiOutlineEnvelope size={18} className="text-zinc-800" aria-hidden />;
  return null;
}

function twoFactorNeeds(security: Security): string[] {
  const needs: string[] = [];
  if (!security.emailVerified) needs.push(security.loginEmail ? 'Verify your email' : 'Add and verify your email');
  if (!security.mobileVerified) needs.push(security.loginMobile ? 'Verify your mobile number' : 'Add and verify your mobile number');
  if (!security.whatsappVerified) needs.push('Verify your WhatsApp number');
  return needs;
}

export default function BusinessSignInPanel({ businessId }: { businessId: string }) {
  const [security, setSecurity] = useState<Security | null>(null);
  const [step, setStep] = useState<'idle' | 'code' | 'password'>('idle');
  const [code, setCode] = useState('');
  const [proof, setProof] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [factorBusy, setFactorBusy] = useState(false);
  const [factorOn, setFactorOn] = useState(false);
  const factorHope = useRef<boolean | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const result = await getBusinessSignInSecurity(businessId);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setSecurity(result);
  };

  useEffect(() => {
    void load();
  }, [businessId]);

  useEffect(() => {
    if (!security) return;
    const server = security.twoFactorEnabled;
    if (factorHope.current == null || factorHope.current === server) {
      factorHope.current = null;
      setFactorOn(server);
    }
  }, [security]);

  if (!security) {
    return <p className="px-4 py-3 text-xs text-zinc-500">{error || 'Loading sign-in settings…'}</p>;
  }

  const canCreate = security.method === 'google' && !security.hasPassword;

  const sendCode = async () => {
    setBusy(true);
    setError('');
    const result = await requestBusinessSignInPasswordOtp(businessId);
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setMessage(result.message || 'Code sent.');
    setStep('code');
  };

  const checkCode = async () => {
    setBusy(true);
    setError('');
    const result = await confirmBusinessSignInPasswordOtp(businessId, code);
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setProof(result.proof);
    setStep('password');
  };

  const save = async () => {
    setBusy(true);
    setError('');
    const result = await saveBusinessSignInPassword(businessId, proof, password, confirm);
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setMessage(result.message || 'Password saved.');
    setStep('idle');
    void load();
  };

  const needs = twoFactorNeeds(security);

  const toggle = async (enabled: boolean) => {
    if (factorBusy || busy) return;
    if (enabled && needs.length) {
      setError(`${needs.join('. ')}. Two-factor authentication turns on after that.`);
      return;
    }
    factorHope.current = enabled;
    setFactorOn(enabled);
    setError('');
    setFactorBusy(true);
    const result = await setBusinessSignInTwoFactor(businessId, enabled);
    setFactorBusy(false);
    if (!result.success) {
      factorHope.current = null;
      setFactorOn(!enabled);
      setError(result.error);
      return;
    }
    setMessage(result.message || '');
    setSecurity((current) => (current ? { ...current, twoFactorEnabled: result.twoFactorEnabled } : current));
  };

  return (
    <div className="space-y-4 border-b border-zinc-100 px-4 py-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Sign-up method</p>
        <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-zinc-900">
          <MethodMark method={security.method} />
          {security.label}
        </p>
        {canCreate ? (
          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
            You signed in with Google, so this account has no password yet. Create one if you also want to sign in with your email and password. Google sign-in will still work.
          </p>
        ) : null}
      </div>

      {canCreate && !security.emailVerified ? (
        <p className="text-xs text-zinc-600">Add and verify your work email before creating a password.</p>
      ) : null}
      {canCreate && security.emailVerified && step === 'idle' ? (
        <button
          type="button"
          onClick={() => void sendCode()}
          disabled={busy}
          className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
        >
          {busy ? 'Sending…' : 'Create your password'}
        </button>
      ) : null}
      {canCreate && step === 'code' ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            placeholder="6-digit code"
            className="w-36 rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          />
          <button type="button" onClick={() => void checkCode()} disabled={busy} className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-semibold text-white">
            Continue
          </button>
        </div>
      ) : null}
      {canCreate && step === 'password' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            type="password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Confirm password"
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          />
          <button type="button" onClick={() => void save()} disabled={busy} className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-semibold text-white sm:col-span-2 sm:w-fit">
            Save password
          </button>
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
          <HiOutlineLockClosed size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-zinc-900">Two-Factor Authentication</p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
          {!factorOn
            ? 'Off. Turn this on to require an email code at every sign-in.'
            : 'On. Each sign-in emails a code before the account opens.'}
          </p>
          {needs.length ? (
            <p className="mt-1 text-xs leading-relaxed text-amber-800">
              {needs.join('. ')}. Two-factor authentication turns on after that.
            </p>
          ) : null}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={factorOn}
          aria-label="Two-Factor Authentication"
          disabled={busy}
          onClick={() => void toggle(!factorOn)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${factorOn ? 'bg-zinc-900' : 'bg-zinc-300'}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${factorOn ? 'left-5' : 'left-0.5'}`} />
        </button>
      </div>
      {message ? <p className="text-xs text-emerald-700">{message}</p> : null}
      {error ? <p className="text-xs text-rose-700">{error}</p> : null}
    </div>
  );
}
