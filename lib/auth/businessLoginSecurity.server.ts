import 'server-only';

import { createHmac, timingSafeEqual } from 'crypto';
import { createServiceClient } from '@/lib/supabase/service';
import { pickPublicBusinessEmail } from '@/lib/placeholderEmail';
import { escapeIlikePattern } from '@/lib/searchMatch';
import {
  assertEmailVerificationProof,
  issueEmailVerificationProof,
} from '@/lib/auth/emailOtp.server';
import { consumeOtpChallenge, issueOtpChallenge, otpIssueErrorMessage } from '@/lib/auth/otpChallenge.server';
import { sendEmailOtpEmail } from '@/lib/email/sendEmailOtp';
import { hashPassword, validatePasswordLength, PASSWORD_MIN_LENGTH_USER } from '@/lib/security/password';
import { enforceRateLimit } from '@/lib/security/enforceRateLimit.server';

const PASSWORD_PURPOSE = 'merchant-password-create';
const LOGIN_PURPOSE = 'business-login-2fa';

export type SignInMethod = 'google' | 'truecaller' | 'whatsapp' | 'password' | 'unknown';

export type BusinessLoginSecurity = {
  method: SignInMethod;
  label: string;
  hasPassword: boolean;
  twoFactorEnabled: boolean;
  email: string;
};

const LABELS: Record<SignInMethod, string> = {
  google: 'Google',
  truecaller: 'Truecaller',
  whatsapp: 'WhatsApp',
  password: 'Email and password',
  unknown: 'Not recorded',
};

function methodOf(provider: string, hasPassword: boolean): SignInMethod {
  const value = provider.toLowerCase();
  if (value === 'google') return 'google';
  if (value === 'truecaller') return 'truecaller';
  if (value.includes('whatsapp')) return 'whatsapp';
  if (value === 'password' || value === 'email' || hasPassword) return 'password';
  return hasPassword ? 'password' : 'unknown';
}

export async function loadBusinessLoginSecurity(
  businessId: string,
  email: string,
  phone = '',
): Promise<BusinessLoginSecurity> {
  const supabase = createServiceClient();
  const normalized = email.trim().toLowerCase();
  let provider = '';
  let userHasPassword = false;
  let businessHasPassword = false;
  let twoFactorEnabled = false;

  if (supabase) {
    if (normalized) {
      const { data: user } = await supabase
        .from('User')
        .select('authProvider, password')
        .ilike('email', escapeIlikePattern(normalized))
        .limit(1)
        .maybeSingle();
      provider = String(user?.authProvider || '');
      userHasPassword = Boolean(user?.password);
    }
    if (!provider && phone) {
      const { data: byPhone } = await supabase
        .from('User')
        .select('authProvider, password')
        .eq('phone', phone)
        .limit(1)
        .maybeSingle();
      provider = String(byPhone?.authProvider || '');
      userHasPassword = userHasPassword || Boolean(byPhone?.password);
    }
    const { data: business } = await supabase
      .from('Business')
      .select('password')
      .eq('id', businessId)
      .maybeSingle();
    businessHasPassword = Boolean(business?.password);
    const { data: factor, error: factorError } = await supabase
      .from('Business')
      .select('twoFactorEnabled')
      .eq('id', businessId)
      .maybeSingle();
    if (!factorError) twoFactorEnabled = Boolean(factor?.twoFactorEnabled);
  }

  const hasPassword = businessHasPassword || userHasPassword;
  const method = methodOf(provider, hasPassword && !provider);
  return {
    method: provider ? methodOf(provider, hasPassword) : method,
    label: LABELS[provider ? methodOf(provider, hasPassword) : method],
    hasPassword,
    twoFactorEnabled,
    email: normalized,
  };
}

async function businessContact(businessId: string) {
  const supabase = createServiceClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from('Business')
    .select('id, workEmail, email, emailVerified, mobileVerified, whatsappVerified, password')
    .eq('id', businessId)
    .maybeSingle();
  if (!data) return null;
  const email = pickPublicBusinessEmail(data.workEmail as string, data.email as string) || '';
  return {
    id: businessId,
    email,
    emailVerified: Boolean(data.emailVerified),
    mobileVerified: Boolean(data.mobileVerified),
    whatsappVerified: Boolean(data.whatsappVerified),
    hasPassword: Boolean(data.password),
  };
}

export async function requestBusinessPasswordOtp(businessId: string) {
  const contact = await businessContact(businessId);
  if (!contact?.email || !contact.emailVerified) {
    return {
      success: false as const,
      error: 'Add your work email in business details and verify it before creating a password.',
    };
  }
  const limit = await enforceRateLimit('authEmail', `password-otp:${contact.email}`);
  if (!limit.ok) return { success: false as const, error: limit.error };
  let code = '';
  try {
    code = await issueOtpChallenge(PASSWORD_PURPOSE, contact.email);
  } catch (error) {
    return { success: false as const, error: otpIssueErrorMessage(error, 'Could not send the code. Try again shortly.') };
  }
  const sent = await sendEmailOtpEmail(contact.email, code, 'account');
  if (!sent) {
    return { success: false as const, error: 'Could not send the email. Try again shortly.' };
  }
  return { success: true as const, message: `We sent a 6-digit code to ${contact.email}.`, email: contact.email };
}

export async function confirmBusinessPasswordOtp(businessId: string, code: string) {
  const contact = await businessContact(businessId);
  if (!contact?.email) return { success: false as const, error: 'Verify your work email first.' };
  const ok = await consumeOtpChallenge(PASSWORD_PURPOSE, contact.email, code);
  if (!ok) return { success: false as const, error: 'That code is incorrect or expired. Request a new one.' };
  return {
    success: true as const,
    proof: issueEmailVerificationProof(PASSWORD_PURPOSE, contact.email),
    email: contact.email,
  };
}

export async function saveBusinessLoginPassword(
  businessId: string,
  proof: string,
  password: string,
  confirm: string,
) {
  const contact = await businessContact(businessId);
  if (!contact?.email || !contact.emailVerified) {
    return { success: false as const, error: 'Verify your work email first.' };
  }
  const proven = assertEmailVerificationProof(PASSWORD_PURPOSE, contact.email, proof);
  if (!proven.ok) return { success: false as const, error: proven.error };
  if (password !== confirm) return { success: false as const, error: 'The two passwords do not match.' };
  const check = validatePasswordLength(password, PASSWORD_MIN_LENGTH_USER);
  if (!check.ok) return { success: false as const, error: check.error || 'Choose a stronger password.' };

  const supabase = createServiceClient();
  if (!supabase) return { success: false as const, error: 'Could not save the password.' };
  const hashed = await hashPassword(password);
  const now = new Date().toISOString();
  const { error } = await supabase
    .from('Business')
    .update({ password: hashed, updatedAt: now })
    .eq('id', businessId);
  if (error) return { success: false as const, error: 'Could not save the password.' };

  const { data: user } = await supabase
    .from('User')
    .select('id')
    .ilike('email', escapeIlikePattern(contact.email))
    .limit(1)
    .maybeSingle();
  if (user?.id) {
    await supabase.from('User').update({ password: hashed, updatedAt: now }).eq('id', user.id);
  }
  return { success: true as const, message: 'Password saved. Google sign-in still works, and email sign-in does too.' };
}

export async function setBusinessTwoFactor(businessId: string, enabled: boolean) {
  const contact = await businessContact(businessId);
  if (!contact) return { success: false as const, error: 'Business not found.' };
  if (enabled) {
    if (!contact.email || !contact.emailVerified || !contact.mobileVerified || !contact.whatsappVerified) {
      return {
        success: false as const,
        error: 'Verify your email, mobile number, and WhatsApp before turning on two-factor sign-in.',
      };
    }
  }
  const supabase = createServiceClient();
  if (!supabase) return { success: false as const, error: 'Could not save this setting.' };
  const { error } = await supabase
    .from('Business')
    .update({ twoFactorEnabled: enabled, updatedAt: new Date().toISOString() })
    .eq('id', businessId);
  if (error) {
    return { success: false as const, error: 'Could not save two-factor sign-in. Add the twoFactorEnabled column and try again.' };
  }
  return {
    success: true as const,
    twoFactorEnabled: enabled,
    message: enabled ? 'Two-factor sign-in is on. The next sign-in asks for an email code.' : 'Two-factor sign-in is off.',
  };
}

const TICKET_TTL_MS = 15 * 60 * 1000;

function ticketSecret() {
  return (
    process.env.PASSWORD_RESET_SECRET?.trim() ||
    process.env.MOBILE_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    ''
  );
}

export function issueLoginTicket(kind: 'user' | 'business', id: string, email: string) {
  const exp = Date.now() + TICKET_TTL_MS;
  const payload = `${kind}:${id}:${email}:${exp}`;
  const sig = createHmac('sha256', ticketSecret()).update(`login-2fa:${payload}`).digest('hex');
  return Buffer.from(`${payload}.${sig}`).toString('base64url');
}

export function readLoginTicket(
  token: string,
): { ok: true; kind: 'user' | 'business'; id: string; email: string } | { ok: false; error: string } {
  const raw = String(token || '').trim();
  if (!raw || !ticketSecret()) return { ok: false, error: 'This sign-in code expired. Sign in again.' };
  try {
    const decoded = Buffer.from(raw, 'base64url').toString('utf8');
    const dot = decoded.lastIndexOf('.');
    const payload = dot > 0 ? decoded.slice(0, dot) : '';
    const sig = dot > 0 ? decoded.slice(dot + 1) : '';
    const expected = createHmac('sha256', ticketSecret()).update(`login-2fa:${payload}`).digest('hex');
    const left = Buffer.from(sig);
    const right = Buffer.from(expected);
    if (!payload || left.length !== right.length || !timingSafeEqual(left, right)) {
      return { ok: false, error: 'This sign-in step expired. Sign in again.' };
    }
    const [kind, id, email, expRaw] = payload.split(':');
    const exp = Number(expRaw);
    if ((kind !== 'user' && kind !== 'business') || !id || !email || !Number.isFinite(exp) || Date.now() > exp) {
      return { ok: false, error: 'This sign-in step expired. Sign in again.' };
    }
    return { ok: true, kind, id, email };
  } catch {
    return { ok: false, error: 'This sign-in step expired. Sign in again.' };
  }
}

/** After the first sign-in check succeeds, email a code instead of opening the session. */
export async function beginBusinessTwoFactor(input: {
  subjectId: string;
  ticketKind: 'user' | 'business';
  email?: string | null;
  isBusinessAccount?: boolean;
  businessId?: string | null;
}): Promise<
  | { required: false }
  | { required: true; email: string; message: string; ticket: string }
  | { required: true; error: string }
> {
  if (input.isBusinessAccount === false) return { required: false };
  const supabase = createServiceClient();
  if (!supabase) return { required: false };

  let row: { twoFactorEnabled?: boolean; workEmail?: string | null; email?: string | null } | null = null;
  if (input.businessId) {
    const { data, error } = await supabase
      .from('Business')
      .select('twoFactorEnabled, workEmail, email')
      .eq('id', input.businessId)
      .maybeSingle();
    if (error) return { required: false };
    row = data;
  } else {
    const email = pickPublicBusinessEmail(input.email || '', '') || '';
    if (!email) return { required: false };
    const fields = 'twoFactorEnabled, workEmail, email';
    const [{ data: byWork }, { data: byMail }] = await Promise.all([
      supabase.from('Business').select(fields).ilike('workEmail', escapeIlikePattern(email)).limit(2),
      supabase.from('Business').select(fields).ilike('email', escapeIlikePattern(email)).limit(2),
    ]);
    row =
      [...(byWork || []), ...(byMail || [])].find((item) => {
        const owned = pickPublicBusinessEmail(item.workEmail as string, item.email as string) || '';
        return owned === email && Boolean(item.twoFactorEnabled);
      }) || null;
  }

  if (!row?.twoFactorEnabled) return { required: false };
  const email = pickPublicBusinessEmail(row.workEmail || '', row.email || '') || pickPublicBusinessEmail(input.email || '', '') || '';
  if (!email) return { required: true, error: 'Add a verified work email before signing in with two-factor.' };

  let code = '';
  try {
    code = await issueOtpChallenge(LOGIN_PURPOSE, email);
  } catch (error) {
    return { required: true, error: otpIssueErrorMessage(error, 'Could not send the sign-in code.') };
  }
  const sent = await sendEmailOtpEmail(email, code, 'login');
  if (!sent) return { required: true, error: 'Could not email the sign-in code. Try again shortly.' };
  return {
    required: true,
    email,
    ticket: issueLoginTicket(input.ticketKind, input.subjectId, email),
    message: `Enter the 6-digit code sent to ${email}.`,
  };
}

export async function completeBusinessTwoFactor(ticket: string, code: string) {
  const parsed = readLoginTicket(ticket);
  if (!parsed.ok) return { success: false as const, error: parsed.error };
  const ok = await consumeOtpChallenge(LOGIN_PURPOSE, parsed.email, code);
  if (!ok) return { success: false as const, error: 'That code is incorrect or expired.' };
  return { success: true as const, kind: parsed.kind, id: parsed.id, email: parsed.email };
}
