'use server';

import {
  completeOwnerDigilocker,
  setEntityTypeForKyc,
  startOwnerDigilocker,
  verifyBusinessKyb,
  type KybMethod,
} from '@/lib/kyb/verifyBusiness.server';
import { assertBusinessSession } from '@/lib/security/session';
import { enforceRateLimit } from '@/lib/security/enforceRateLimit.server';

const METHODS = new Set<KybMethod>(['pan', 'udyam', 'gstin', 'cin']);

export async function setBusinessEntityTypeForKyc(businessId: string, entityType: string) {
  if (!businessId) return { success: false as const, error: 'Business ID is required' };

  const auth = await assertBusinessSession(businessId);
  if (!auth.ok) return { success: false as const, error: auth.error };

  const limit = await enforceRateLimit('kyb', businessId);
  if (!limit.ok) return { success: false as const, error: limit.error };

  return setEntityTypeForKyc(businessId, entityType);
}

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
