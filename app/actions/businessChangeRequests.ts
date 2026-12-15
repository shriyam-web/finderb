'use server';

import { toPublicError } from '@/lib/errors/publicError';

import { createDataClient } from '@/utils/supabase/server';

import {
  CATEGORY_CHANGE_FIELD,
  CHANGE_REQUEST_BUSINESS_COLUMN,
  type BusinessChangeRequest,
  type BusinessChangeRequestField,
} from '@/lib/businessChangeRequest';
import { assertBusinessSession } from '@/lib/security/session';
import { assertBusinessTab } from '@/lib/businessTeam/teamActor.server';
import { enforceRateLimit } from '@/lib/security/enforceRateLimit.server';
import { mixedNameLanguageError } from '@/lib/businessAbout';
import { categoryBelongsTo, categoryLeaf } from '@/lib/alsoServes';
import { splitBusinessCategories } from '@/lib/categoryTree';
import { ownershipDetailsLock } from '@/lib/ownershipRequest.server';
import {
  isKycIdentityLocked,
  KYC_IDENTITY_LOCKED_MESSAGE,
} from '@/lib/businessVerification';
import { createServiceClient } from '@/lib/supabase/service';

async function loadCurrentValue(
  supabase: Awaited<ReturnType<typeof createDataClient>>,
  businessId: string,
  field: BusinessChangeRequestField,
) {
  const column = CHANGE_REQUEST_BUSINESS_COLUMN[field];
  const { data, error } = await supabase
    .from('Business')
    .select(column)
    .eq('id', businessId)
    .maybeSingle();

  if (error || !data) return null;
  return String((data as Record<string, unknown>)[column] || '').trim();
}

export async function getPendingChangeRequest(businessId: string, field: BusinessChangeRequestField) {
  try {
    if (!businessId) {
      return { success: false as const, error: 'Business ID is required' };
    }

    const auth = await assertBusinessSession(businessId);
    if (!auth.ok) {
      return { success: false as const, error: auth.error };
    }

    const supabase = await createDataClient();
    const { data, error } = await supabase
      .from('business_change_requests')
      .select('*')
      .eq('business_id', businessId)
      .eq('field', field)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return {
      success: true as const,
      request: (data as BusinessChangeRequest | null) ?? null,
    };
  } catch (error: unknown) {
    const msg = toPublicError(error, 'Could not load change request');
    console.error('Get Pending Change Request Error:', error);
    return { success: false as const, error: msg };
  }
}

export async function getPendingCategoryChangeRequest(businessId: string) {
  return getPendingChangeRequest(businessId, CATEGORY_CHANGE_FIELD);
}

export async function submitChangeRequest(params: {
  businessId: string;
  field: BusinessChangeRequestField;
  requestedValue: string;
  merchantNote?: string;
}) {
  try {
    const writeLimit = await enforceRateLimit('write', `change-request:${params.field}:${params.businessId}`);
    if (!writeLimit.ok) {
      return { success: false as const, error: writeLimit.error };
    }

    const businessId = params.businessId?.trim();
    const requestedValue = params.requestedValue?.trim();
    const merchantNote = params.merchantNote?.trim() || null;

    if (!businessId || !requestedValue) {
      return { success: false as const, error: 'Please provide the requested value.' };
    }
    if (params.field === 'legal_business_name' || params.field === 'display_name') {
      if (requestedValue.length > 50) {
        return { success: false as const, error: 'Business name must be 50 characters or fewer.' };
      }
    }
    if (params.field === 'display_name') {
      const mixed = mixedNameLanguageError(requestedValue);
      if (mixed) return { success: false as const, error: mixed };
    }

    const auth = await assertBusinessTab(businessId, 'settings', 'edit');
    if (!auth.ok) {
      return { success: false as const, error: auth.error };
    }
    const locked = await ownershipDetailsLock(businessId);
    if (locked.locked) return { success: false as const, error: locked.error };

    if (params.field === 'legal_business_name') {
      const service = createServiceClient();
      const { data: kycRow } = service
        ? await service.from('Business').select('kycStatus').eq('id', businessId).maybeSingle()
        : { data: null };
      if (isKycIdentityLocked(kycRow?.kycStatus)) {
        return { success: false as const, error: KYC_IDENTITY_LOCKED_MESSAGE };
      }
    }

    const supabase = await createDataClient();
    const currentValue = await loadCurrentValue(supabase, businessId, params.field);

    if (currentValue == null) {
      return { success: false as const, error: 'Could not load the current value.' };
    }

    if (currentValue.toLowerCase() === requestedValue.toLowerCase()) {
      return {
        success: false as const,
        error: 'Choose a value that is different from your current one.',
      };
    }

    if (params.field === CATEGORY_CHANGE_FIELD) {
      const alreadyListed = splitBusinessCategories(requestedValue).some((part) => {
        const leaf = categoryLeaf(part);
        return categoryBelongsTo(currentValue, part) || categoryBelongsTo(currentValue, leaf);
      });
      if (alreadyListed) {
        return {
          success: false as const,
          error: 'This business is already listed in that category. Choose a different one.',
        };
      }
    }

    const { data: existing } = await supabase
      .from('business_change_requests')
      .select('id')
      .eq('business_id', businessId)
      .eq('field', params.field)
      .eq('status', 'pending')
      .maybeSingle();

    if (existing) {
      return {
        success: false as const,
        error: 'You already have a pending change request for this field. Wait for admin review.',
      };
    }

    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('business_change_requests')
      .insert({
        business_id: businessId,
        field: params.field,
        current_value: currentValue,
        requested_value: requestedValue,
        status: 'pending',
        merchant_note: merchantNote,
        created_at: now,
        updated_at: now,
      })
      .select('*')
      .single();

    if (error) throw error;

    return {
      success: true as const,
      request: data as BusinessChangeRequest,
    };
  } catch (error: unknown) {
    const msg = toPublicError(error, 'Could not submit change request');
    console.error('Submit Change Request Error:', error);
    return { success: false as const, error: msg };
  }
}

export async function submitCategoryChangeRequest(params: {
  businessId: string;
  requestedCategory: string;
  merchantNote?: string;
}) {
  return submitChangeRequest({
    businessId: params.businessId,
    field: CATEGORY_CHANGE_FIELD,
    requestedValue: params.requestedCategory,
    merchantNote: params.merchantNote,
  });
}
