'use server';

import {
  applyKybRegisteredNameAndVerify,
  completeOwnerDigilocker,
  startOwnerDigilocker,
  verifyBusinessKyb,
  type KybApplyField,
  type KybMethod,
} from '@/lib/kyb/verifyBusiness.server';
import { assertBusinessSession } from '@/lib/security/session';
import { enforceRateLimit } from '@/lib/security/enforceRateLimit.server';

const METHODS = new Set<KybMethod>(['pan', 'udyam', 'gstin', 'cin']);
const APPLY_FIELDS = new Set<KybApplyField>(['owner_name', 'businessName']);

export async function startBusinessOwnerDigilocker(businessId: string) {
  if (!businessId) return { success: false as const, error: 'Business ID is required' };

  const auth = await assertBusinessSession(businessId);
  if (!auth.ok) return { success: false as const, error: auth.error };

  const limit = await enforceRateLimit('kyb', businessId);
  if (!limit.ok) return { success: false as const, error: limit.error };

  return startOwnerDigilocker(businessId);
}

export async function completeBusinessOwnerDigilocker(businessId: string) {
  if (!businessId) return { success: false as const, error: 'Business ID is required' };

  const auth = await assertBusinessSession(businessId);
  if (!auth.ok) return { success: false as const, error: auth.error };

  const limit = await enforceRateLimit('kyb', businessId);
  if (!limit.ok) return { success: false as const, error: limit.error };

  return completeOwnerDigilocker(businessId);
}

export async function submitBusinessKyb(businessId: string, method: string, value: string) {
  if (!businessId) return { success: false as const, error: 'Business ID is required' };
  if (!METHODS.has(method as KybMethod)) {
    return { success: false as const, error: 'Choose PAN, Udyam, GSTIN, or CIN.' };
  }

  const auth = await assertBusinessSession(businessId);
  if (!auth.ok) return { success: false as const, error: auth.error };

  const limit = await enforceRateLimit('kyb', businessId);
  if (!limit.ok) return { success: false as const, error: limit.error };

  return verifyBusinessKyb(businessId, method as KybMethod, value);
}

export async function applyKybNameAndSubmit(
  businessId: string,
  method: string,
  value: string,
  registeredName: string,
  applyField: string,
) {
  if (!businessId) return { success: false as const, error: 'Business ID is required' };
  const allowedMethod = method === 'owner' || METHODS.has(method as KybMethod);
  if (!allowedMethod) {
    return { success: false as const, error: 'Choose a valid verification method.' };
  }
  if (!APPLY_FIELDS.has(applyField as KybApplyField)) {
    return { success: false as const, error: 'Invalid apply field.' };
  }
  if (!registeredName?.trim()) {
    return { success: false as const, error: 'Registered name is required.' };
  }

  const auth = await assertBusinessSession(businessId);
  if (!auth.ok) return { success: false as const, error: auth.error };

  const limit = await enforceRateLimit('kyb', businessId);
  if (!limit.ok) return { success: false as const, error: limit.error };

  return applyKybRegisteredNameAndVerify(
    businessId,
    method as KybMethod | 'owner',
    value,
    registeredName,
    applyField as KybApplyField,
  );
}
