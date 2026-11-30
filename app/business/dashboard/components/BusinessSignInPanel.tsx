'use client';

import { useEffect, useState } from 'react';
import { HiOutlineLockClosed } from 'react-icons/hi2';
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
  emailVerified: boolean;
  mobileVerified: boolean;
  whatsappVerified: boolean;
};

export default function BusinessSignInPanel({ businessId }: { businessId: string }) {
  const [security, setSecurity] = useState<Security | null>(null);
  const [step, setStep] = useState<'idle' | 'code' | 'password'>('idle');
  const [code, setCode] = useState('');
  const [proof, setProof] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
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

  if (!security) {
    return <p className="px-4 py-3 text-xs text-zinc-500">{error || 'Loading sign-in settings…'}</p>;
  }

  const canCreate = security.method === 'google' && !security.hasPassword;
  const contactsReady = security.emailVerified && security.mobileVerified && security.whatsappVerified;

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

  const toggle = async (enabled: boolean) => {
    setBusy(true);
    setError('');
    const result = await setBusinessSignInTwoFactor(businessId, enabled);
    setBusy(false);
    if (!result.success) {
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
        <p className="mt-1 text-sm font-semibold text-zinc-900">{security.label}</p>
        {security.method === 'google' ? (
          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
            You can sign in directly with your Google profile. Email and password access is optional.
          </p>
        ) : null}
        {security.method === 'google' && security.hasPassword ? (
          <p className="mt-1 text-xs text-zinc-600">Email and password sign-in is on. Google sign-in still works.</p>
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
          <p className="text-sm font-semibold text-zinc-900">2FA</p>
          <p className="text-xs font-medium text-zinc-500">2 Factor Authentication</p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
            {security.twoFactorEnabled
              ? 'On. Each sign-in emails a code before the account opens.'
              : 'Off. Turn this on to require an email code at every sign-in.'}
          </p>
          {!contactsReady ? (
            <p className="mt-1 text-xs text-amber-800">Verify your email, mobile number, and WhatsApp before this can be turned on.</p>
          ) : null}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={security.twoFactorEnabled}
          aria-label="2 Factor Authentication"
          disabled={busy || (!security.twoFactorEnabled && !contactsReady)}
          onClick={() => void toggle(!security.twoFactorEnabled)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${security.twoFactorEnabled ? 'bg-zinc-900' : 'bg-zinc-300'}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${security.twoFactorEnabled ? 'left-5' : 'left-0.5'}`} />
        </button>
      </div>
      {message ? <p className="text-xs text-emerald-700">{message}</p> : null}
      {error ? <p className="text-xs text-rose-700">{error}</p> : null}
    </div>
  );
}
