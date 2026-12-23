import 'server-only';

import { createClient } from '@/utils/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { cookies } from 'next/headers';
import {
  getRegistrationConflict,
  getAlternateAccountType,
  lookupEmailAccountTypes,
  registrationConflictFailure,
} from '@/lib/emailAccountLookup';
import {
  hashPassword,
  PASSWORD_MIN_LENGTH_USER,
  validatePasswordLength,
  verifyPassword,
} from '@/lib/security/password';
import { createMobileSessionToken } from '@/lib/auth/mobileToken';
import { effectiveMediaProvider, s3Env } from '@/lib/media/runtime';
import {
  extractIndianMobileDigits,
  indianMobileValidationError,
  normalizeIndianPhoneForStorage,
} from '@/lib/indianPhone';
import { assertPhoneProof } from '@/lib/auth/phoneVerify.server';
import {
  BUSINESS_PROFILE_LOCKED_MESSAGE,
  findBusinessForIdentity,
  withBusinessProfile,
} from '@/lib/auth/merchantPortal.server';
import { syncOAuthUserToAppSession } from '@/lib/auth/syncOAuthUser.server';
import { beginBusinessTwoFactor } from '@/lib/auth/businessLoginSecurity.server';
import { createClient as createSupabaseJsClient } from '@supabase/supabase-js';
import { escapeIlikePattern } from '@/lib/searchMatch';
import {
  assertEmailVerificationProof,
  USER_EMAIL_PURPOSE,
} from '@/lib/auth/emailOtp.server';
import { displayAccountEmail, isSyntheticLoginEmail } from '@/lib/syntheticLoginEmail';
import type { TeamAccessMap } from '@/lib/businessTeam/teamAccess';

export const MOBILE_USER_FIELDS =
  'id, fullName, email, favorites, searchHistory, createdAt, updatedAt, avatarUrl, authProvider, phone';

export type MobileAuthUser = {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  favorites?: unknown;
  searchHistory?: unknown;
  createdAt?: string;
  updatedAt?: string;
  avatarUrl?: string | null;
  authProvider?: string | null;
  /** True when this login is linked to a Business row (merchant credentials / email). */
  isBusinessAccount?: boolean;
  isBusinessOwner?: boolean;
  teamMemberId?: string | null;
  teamAccess?: TeamAccessMap | null;
  businessId?: string | null;
  businessName?: string | null;
  businessSlug?: string | null;
  selectedPlan?: string | null;
  paymentStatus?: string | null;
  planExpiresAt?: string | null;
  billingCycle?: string | null;
};

export type MobileAuthSuccess = {
  success: true;
  token: string;
  user: MobileAuthUser;
  isNewUser?: boolean;
};

export type MobileTwoFactorChallenge = {
  success: true;
  twoFactorRequired: true;
  email: string;
  message: string;
  ticket: string;
};

export type MobileAuthFailure = {
  success: false;
  error: string;
  suggestedLoginPath?: string;
  registeredAs?: string;
};

function dbClient() {
  return createServiceClient();
}

async function finishLogin(
  user: MobileAuthUser,
  isNewUser = false,
  skipTwoFactor = false,
): Promise<MobileAuthSuccess | MobileTwoFactorChallenge | MobileAuthFailure> {
  if (!skipTwoFactor) {
    const gate = await beginBusinessTwoFactor({
      subjectId: user.id,
      ticketKind: 'user',
      email: user.email,
      isBusinessAccount: user.isBusinessAccount,
      businessId: user.businessId,
    });
    if (gate.required) {
      if ('error' in gate) return { success: false, error: gate.error };
      return {
        success: true,
        twoFactorRequired: true,
        email: gate.email,
        message: gate.message,
        ticket: gate.ticket,
      };
    }
  }
  return {
    success: true,
    token: createMobileSessionToken(user.id),
    user,
    isNewUser,
  };
}

async function loadPublicUser(userId: string): Promise<MobileAuthUser | null> {
  const service = dbClient();
  const supabase = service ?? createClient(await cookies());
  const { data } = await supabase
    .from('User')
    .select(MOBILE_USER_FIELDS)
    .eq('id', userId)
    .maybeSingle();
  if (!data) return null;
  const user = await enrichWithBusinessLink(data as MobileAuthUser);
  return { ...user, email: displayAccountEmail(user.email) };
}

async function enrichWithBusinessLink(user: MobileAuthUser): Promise<MobileAuthUser> {
  const owned = await findBusinessForIdentity(
    {
      email: user.email,
      phone: user.phone,
    },
    { includeTeam: false },
  );

  if (owned?.id) {
    const { ownerTeamAccess } = await import('@/lib/businessTeam/teamAccess');
    return {
      ...withBusinessProfile(user, owned),
      isBusinessAccount: true,
      isBusinessOwner: true,
      teamMemberId: null,
      teamAccess: ownerTeamAccess(),
      businessId: owned.id,
      businessName: owned.businessName || null,
      businessSlug: owned.slug || null,
      selectedPlan: owned.effectivePlan,
      paymentStatus: owned.paymentStatus,
      planExpiresAt: owned.planExpiresAt,
      billingCycle: owned.billingCycle,
    };
  }

  const { findActiveTeamMembership } = await import('@/lib/businessTeam/teamInvites.server');
  const team = await findActiveTeamMembership({
    email: user.email,
    phone: user.phone,
  });

  if (!team?.business.id) {
    return {
      ...user,
      isBusinessAccount: false,
      isBusinessOwner: false,
      teamMemberId: null,
      teamAccess: null,
      businessId: null,
      businessName: null,
      businessSlug: null,
      selectedPlan: null,
      paymentStatus: null,
      planExpiresAt: null,
      billingCycle: null,
    };
  }

  return {
    ...withBusinessProfile(user, team.business),
    isBusinessAccount: true,
    isBusinessOwner: false,
    teamMemberId: team.memberId,
    teamAccess: team.access,
    businessId: team.business.id,
    businessName: team.business.businessName || null,
    businessSlug: team.business.slug || null,
    selectedPlan: team.business.effectivePlan,
    paymentStatus: team.business.paymentStatus,
    planExpiresAt: team.business.planExpiresAt,
    billingCycle: team.business.billingCycle,
  };
}

/** Create or reuse a consumer User row for a merchant so they can use the app. */
async function ensureUserFromMerchantEmail(
  email: string,
  password: string,
  extras?: { fullName?: string | null; phone?: string | null; avatarUrl?: string | null }
): Promise<MobileAuthUser | null> {
  const normalizedEmail = email.toLowerCase().trim();
  const service = dbClient();
  const supabase = service ?? createClient(await cookies());
  // PostgREST `or` values: double-quoted, with `\` and `"` escaped on top of the LIKE escapes.
  const quotedEmailPattern = `"${escapeIlikePattern(normalizedEmail).replace(/[\\"]/g, '\\$&')}"`;

  const { data: businesses } = await supabase
    .from('Business')
    .select('id, password, businessName, mobile, profilePictureUrl, workEmail, email')
    .or(`workEmail.ilike.${quotedEmailPattern},email.ilike.${quotedEmailPattern}`)
    .limit(8);

  const rows = (businesses || []) as Array<{
    id: string;
    password: string;
    businessName?: string | null;
    mobile?: string | null;
    profilePictureUrl?: string | null;
  }>;

  let matched: (typeof rows)[number] | null = null;
  for (const row of rows) {
    const verification = await verifyPassword(password, row.password);
    if (verification.valid) {
      matched = row;
      break;
    }
  }
  if (!matched) {
    const { verifyTeamMemberPassword } = await import('@/lib/businessTeam/teamInvites.server');
    const team = await verifyTeamMemberPassword({ email: normalizedEmail, password });
    if (!team) return null;
    matched = {
      id: team.businessId,
      password,
      businessName: extras?.fullName,
      mobile: extras?.phone || team.mobile,
      profilePictureUrl: extras?.avatarUrl,
    };
  }

  const hashedPassword = await hashPassword(password);
  const now = new Date().toISOString();

  const { data: existing } = await supabase
    .from('User')
    .select(MOBILE_USER_FIELDS)
    .ilike('email', escapeIlikePattern(normalizedEmail))
    .maybeSingle();

  if (existing) {
    await supabase
      .from('User')
      .update({
        password: hashedPassword,
        phone: extras?.phone || matched.mobile || (existing as MobileAuthUser).phone || null,
        avatarUrl:
          extras?.avatarUrl ||
          matched.profilePictureUrl ||
          (existing as MobileAuthUser).avatarUrl ||
          null,
        updatedAt: now,
      })
      .eq('id', (existing as MobileAuthUser).id);
    const refreshed = await loadPublicUser((existing as MobileAuthUser).id);
    return refreshed;
  }

  const fullName =
    (extras?.fullName || matched.businessName || normalizedEmail.split('@')[0] || 'FinderB User').trim();

  const insertRow = {
    id: crypto.randomUUID(),
    fullName,
    email: normalizedEmail,
    password: hashedPassword,
    phone: extras?.phone || matched.mobile || null,
    avatarUrl: extras?.avatarUrl || matched.profilePictureUrl || null,
    authProvider: 'password',
    favorites: [],
    searchHistory: [],
    signupClient: 'mobile' as const,
    createdAt: now,
    updatedAt: now,
  };
  let { data: created, error } = await supabase
    .from('User')
    .insert(insertRow)
    .select(MOBILE_USER_FIELDS)
    .single();
  if (error && /signupClient/i.test(error.message || '')) {
    const withoutClient = { ...insertRow } as Record<string, unknown>;
    delete withoutClient.signupClient;
    const retry = await supabase.from('User').insert(withoutClient).select(MOBILE_USER_FIELDS).single();
    created = retry.data;
    error = retry.error;
  }

  if (error || !created) {
    console.error('[mobile] ensureUserFromMerchantEmail', error);
    return null;
  }

  const user = await enrichWithBusinessLink(created as MobileAuthUser);
  return { ...user, email: displayAccountEmail(user.email) };
}

async function ensureUserFromMerchantPhone(
  identifier: string,
  password: string
): Promise<MobileAuthUser | null> {
  const digits = extractIndianMobileDigits(identifier);
  if (digits.length < 10) return null;
  const service = dbClient();
  const supabase = service ?? createClient(await cookies());
  const pattern = `%${escapeIlikePattern(digits)}`;
  const [byMobile, byOwner, byPublic] = await Promise.all([
    supabase.from('Business').select('id, password, businessName, mobile, owner_mobile, publicPhone, profilePictureUrl, workEmail, email').ilike('mobile', pattern).limit(8),
    supabase.from('Business').select('id, password, businessName, mobile, owner_mobile, publicPhone, profilePictureUrl, workEmail, email').ilike('owner_mobile', pattern).limit(8),
    supabase.from('Business').select('id, password, businessName, mobile, owner_mobile, publicPhone, profilePictureUrl, workEmail, email').ilike('publicPhone', pattern).limit(8),
  ]);
  const rows = [...(byMobile.data ?? []), ...(byOwner.data ?? []), ...(byPublic.data ?? [])] as Array<{
    id: string;
    password: string;
    businessName?: string | null;
    mobile?: string | null;
    owner_mobile?: string | null;
    publicPhone?: string | null;
    profilePictureUrl?: string | null;
    workEmail?: string | null;
    email?: string | null;
  }>;
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    const phones = [row.mobile, row.owner_mobile, row.publicPhone];
    if (!phones.some((value) => extractIndianMobileDigits(value) === digits)) continue;
    const verification = await verifyPassword(password, row.password);
    if (!verification.valid) continue;
    const loginEmail = (row.workEmail || row.email || '').trim();
    if (!loginEmail) return null;
    return ensureUserFromMerchantEmail(loginEmail, password, {
      fullName: row.businessName,
      phone: digits,
      avatarUrl: row.profilePictureUrl,
    });
  }
  const { verifyTeamMemberPassword } = await import('@/lib/businessTeam/teamInvites.server');
  const team = await verifyTeamMemberPassword({ phone: digits, password });
  if (!team) return null;
  const loginEmail = team.email || `${digits}@whatsapp.finderb.local`;
  return ensureUserFromMerchantEmail(loginEmail, password, {
    fullName: null,
    phone: digits,
    avatarUrl: null,
  });
}

export async function mobileLoginWithPassword(
  email: string,
  password: string
): Promise<MobileAuthSuccess | MobileTwoFactorChallenge | MobileAuthFailure> {
  const normalizedPassword = password.trim();
  if (!email.trim() || !normalizedPassword) {
    return { success: false, error: 'Email or mobile number and password are required' };
  }

  const passwordCheck = validatePasswordLength(normalizedPassword, 1);
  if (!passwordCheck.ok) {
    return { success: false, error: passwordCheck.error || 'Invalid password' };
  }

  const normalizedEmail = email.toLowerCase().trim();
  const service = dbClient();
  const supabase = service ?? createClient(await cookies());

  if (!normalizedEmail.includes('@')) {
    const linkedByPhone = await ensureUserFromMerchantPhone(email, normalizedPassword);
    if (linkedByPhone) {
      const publicUser = await loadPublicUser(linkedByPhone.id);
      if (!publicUser) return { success: false, error: 'Could not load your account.' };
      return finishLogin(publicUser);
    }
    return { success: false, error: 'No business account found with this mobile number.' };
  }

  const { data: user, error } = await supabase
    .from('User')
    .select('id, password, authProvider')
    .ilike('email', escapeIlikePattern(normalizedEmail))
    .maybeSingle();

  if (user && !error) {
    const verification = await verifyPassword(normalizedPassword, user.password);
    if (verification.valid) {
      if (verification.needsRehash) {
        const hashedPassword = await hashPassword(normalizedPassword);
        await supabase
          .from('User')
          .update({ password: hashedPassword, updatedAt: new Date().toISOString() })
          .eq('id', user.id);
      }
      const publicUser = await loadPublicUser(user.id);
      if (!publicUser) {
        return { success: false, error: 'Could not load your account.' };
      }
      return finishLogin(publicUser);
    }

    // Consumer password failed — accept Business password and sync the User row.
    const linked = await ensureUserFromMerchantEmail(normalizedEmail, normalizedPassword);
    if (linked) {
      const publicUser = await loadPublicUser(linked.id);
      if (!publicUser) return { success: false, error: 'Could not load your account.' };
      return finishLogin(publicUser);
    }

    if (user.authProvider) {
      const providerLabel =
        user.authProvider === 'google'
          ? 'Google'
          : user.authProvider === 'truecaller'
            ? 'Truecaller'
            : user.authProvider === 'whatsapp'
              ? 'WhatsApp'
              : user.authProvider.charAt(0).toUpperCase() + user.authProvider.slice(1);
      return {
        success: false,
        error: `This account uses ${providerLabel} sign-in. Please continue with ${providerLabel}.`,
      };
    }
    return { success: false, error: 'Incorrect password.' };
  }

  // No User row — try merchant bridge, then classify remaining failures.
  const linked = await ensureUserFromMerchantEmail(normalizedEmail, normalizedPassword);
  if (linked) {
    const publicUser = await loadPublicUser(linked.id);
    if (!publicUser) return { success: false, error: 'Could not load your account.' };
    return finishLogin(publicUser);
  }

  const accountTypes = await lookupEmailAccountTypes(supabase, normalizedEmail);
  const alternateType = getAlternateAccountType(accountTypes, 'user');
  if (alternateType === 'merchant') {
    return { success: false, error: 'Incorrect password.' };
  }
  return { success: false, error: 'No account found with this email.' };
}

export async function mobileRegisterWithPassword(formData: {
  fullName?: string;
  email?: string;
  password?: string;
}): Promise<MobileAuthSuccess | MobileAuthFailure> {
  if (!formData.fullName || !formData.email || !formData.password) {
    return { success: false, error: 'All fields are required' };
  }

  const passwordCheck = validatePasswordLength(
    formData.password,
    PASSWORD_MIN_LENGTH_USER
  );
  if (!passwordCheck.ok) {
    return { success: false, error: passwordCheck.error || 'Invalid password' };
  }

  const normalizedEmail = formData.email.toLowerCase().trim();
  const supabase = dbClient() ?? createClient(await cookies());

  const existingAccount = await getRegistrationConflict(
    supabase,
    normalizedEmail,
    'user'
  );
  if (existingAccount) return registrationConflictFailure(existingAccount, 'user');

  const hashedPassword = await hashPassword(formData.password);
  const now = new Date().toISOString();
  const insertRow = {
    id: crypto.randomUUID(),
    fullName: formData.fullName.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    favorites: [],
    searchHistory: [],
    signupClient: 'mobile' as const,
    createdAt: now,
    updatedAt: now,
  };
  let { data: user, error } = await supabase
    .from('User')
    .insert(insertRow)
    .select(MOBILE_USER_FIELDS)
    .single();
  if (error && /signupClient/i.test(error.message || '')) {
    const withoutClient = { ...insertRow } as Record<string, unknown>;
    delete withoutClient.signupClient;
    const retry = await supabase.from('User').insert(withoutClient).select(MOBILE_USER_FIELDS).single();
    user = retry.data;
    error = retry.error;
  }

  if (error || !user) {
    if (error?.code === '23505') {
      return { success: false, error: 'This email already exists.' };
    }
    console.error('[mobile register]', error);
    return { success: false, error: 'Could not create your account. Please try again.' };
  }

  return {
    success: true,
    token: createMobileSessionToken(user.id),
    user: user as MobileAuthUser,
    isNewUser: true,
  };
}

export async function mobileLoginWithSupabaseAccessToken(
  accessToken: string
): Promise<MobileAuthSuccess | MobileTwoFactorChallenge | MobileAuthFailure> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    return { success: false, error: 'Auth is not configured.' };
  }

  const supabaseAuth = createSupabaseJsClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabaseAuth.auth.getUser(accessToken);
  if (error || !data.user) {
    return { success: false, error: 'Google sign-in expired. Please try again.' };
  }

  const sync = await syncOAuthUserToAppSession(data.user, {
    setSession: false,
    signupClient: 'mobile',
  });
  if (!sync.success) {
    return {
      success: false,
      error: sync.error,
      suggestedLoginPath: sync.suggestedLoginPath,
    };
  }

  const publicUser = await loadPublicUser(sync.userId);
  if (!publicUser) {
    return { success: false, error: 'Could not load your account.' };
  }

  return finishLogin(publicUser, sync.isNewUser);
}

export async function mobileGetUserFromToken(
  token: string
): Promise<MobileAuthUser | null> {
  const { verifyMobileSessionToken } = await import('@/lib/auth/mobileToken');
  const userId = verifyMobileSessionToken(token);
  if (!userId) return null;
  return loadPublicUser(userId);
}

export async function mobileAuthSuccessForUserId(
  userId: string,
  isNewUser = false,
  options?: { skipTwoFactor?: boolean }
): Promise<MobileAuthSuccess | MobileTwoFactorChallenge | MobileAuthFailure> {
  const publicUser = await loadPublicUser(userId);
  if (!publicUser) {
    return { success: false, error: 'Could not load your account.' };
  }
  return finishLogin(publicUser, isNewUser, options?.skipTwoFactor);
}

async function isAllowedAvatarUrl(url: unknown) {
  try {
    const parsed = new URL(String(url));
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname === 'res.cloudinary.com') return true;
    const host = s3Env().cdnHost;
    return (await effectiveMediaProvider()) === 's3' && host !== '' && parsed.hostname === host;
  } catch {
    return false;
  }
}

async function isBusinessLinkedUser(
  user: { email?: string | null; phone?: string | null } | null | undefined,
): Promise<boolean> {
  if (!user) return false;
  return Boolean(await findBusinessForIdentity({ email: user.email, phone: user.phone }));
}

/** Business-linked logins take their profile from the business, so it is edited only there. */
export async function businessProfileLockError(userId: string): Promise<string | null> {
  const supabase = dbClient() ?? createClient(await cookies());
  const { data } = await supabase.from('User').select('email, phone').eq('id', userId).maybeSingle();
  return (await isBusinessLinkedUser(data)) ? BUSINESS_PROFILE_LOCKED_MESSAGE : null;
}

export async function mobileUpdateProfile(
  userId: string,
  patch: {
    fullName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string | null;
    emailVerificationToken?: string;
    phoneVerificationToken?: string;
  }
): Promise<MobileAuthSuccess | MobileAuthFailure> {
  const service = dbClient();
  const supabase = service ?? createClient(await cookies());

  const { data: current } = await supabase
    .from('User')
    .select('authProvider, email, phone')
    .eq('id', userId)
    .maybeSingle();
  if (await isBusinessLinkedUser(current)) {
    return { success: false, error: BUSINESS_PROFILE_LOCKED_MESSAGE };
  }
  const provider = String(current?.authProvider || '').toLowerCase();
  const emailLocked = provider === 'google';
  const phoneLocked = provider === 'truecaller' || provider.includes('whatsapp');

  const updates: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  if (typeof patch.fullName === 'string') {
    const name = patch.fullName.trim();
    if (name.length < 2) {
      return { success: false, error: 'Name must be at least 2 characters.' };
    }
    updates.fullName = name;
  }

  if (typeof patch.email === 'string') {
    const email = patch.email.toLowerCase().trim();
    const currentEmail = String(current?.email || '').toLowerCase().trim();
    if (emailLocked && email !== currentEmail) {
      return { success: false, error: 'This email comes from Google and cannot be changed.' };
    }
    if (!email.includes('@') || !email.includes('.')) {
      return { success: false, error: 'Enter a valid email address.' };
    }
    const currentReal = isSyntheticLoginEmail(currentEmail) ? '' : currentEmail;
    if (email !== currentReal) {
      const proof = assertEmailVerificationProof(
        USER_EMAIL_PURPOSE,
        email,
        patch.emailVerificationToken,
      );
      if (!proof.ok) return { success: false, error: proof.error };
      updates.emailVerified = true;
    }
    const { data: clash } = await supabase
      .from('User')
      .select('id')
      .ilike('email', escapeIlikePattern(email))
      .neq('id', userId)
      .maybeSingle();
    if (clash?.id) {
      return { success: false, error: 'That email is already used by another account.' };
    }
    updates.email = email;
  }

  if (typeof patch.phone === 'string') {
    const raw = patch.phone.trim();
    const currentPhone = extractIndianMobileDigits(current?.phone || '');
    const changing = raw ? normalizeIndianPhoneForStorage(raw) !== currentPhone : Boolean(currentPhone);
    if (phoneLocked && currentPhone && changing) {
      return {
        success: false,
        error: 'You sign in with this mobile number, so it cannot be changed.',
      };
    }
    if (!raw) {
      updates.phone = null;
    } else if (normalizeIndianPhoneForStorage(raw) !== currentPhone) {
      const phoneError = indianMobileValidationError(raw, {
        required: true,
        label: 'mobile number',
      });
      if (phoneError) return { success: false, error: phoneError };
      const phone = normalizeIndianPhoneForStorage(raw);
      const proof = assertPhoneProof(userId, phone, patch.phoneVerificationToken);
      if (!proof.ok) return { success: false, error: proof.error };
      const { data: clash } = await supabase
        .from('User')
        .select('id')
        .eq('phone', phone)
        .neq('id', userId)
        .maybeSingle();
      if (clash?.id) {
        return {
          success: false,
          error: 'This mobile number is already linked to another account.',
        };
      }
      updates.phone = phone;
      updates.phoneVerified = true;
    }
  }

  if (patch.avatarUrl !== undefined) {
    if (patch.avatarUrl !== null && !(await isAllowedAvatarUrl(patch.avatarUrl))) {
      return { success: false, error: 'Upload the photo again.' };
    }
    updates.avatarUrl = patch.avatarUrl;
  }

  const { error } = await supabase.from('User').update(updates).eq('id', userId);
  if (error) {
    console.error('[mobile profile]', error);
    const code = (error as { code?: string }).code;
    const message = String((error as { message?: string }).message || '');
    if (code === '23505' || /phone/i.test(message)) {
      return {
        success: false,
        error: 'This mobile number is already linked to another account.',
      };
    }
    return { success: false, error: 'Could not update your profile.' };
  }

  const session = await mobileAuthSuccessForUserId(userId, false, { skipTwoFactor: true });
  if (!session.success || 'twoFactorRequired' in session) {
    return { success: false, error: 'Could not update your profile.' };
  }
  return session;
}
