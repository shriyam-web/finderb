import 'server-only';

import { revalidatePath } from 'next/cache';
import { createServiceClient } from '@/lib/supabase/service';
import { enforceRateLimitForKey } from '@/lib/security/rateLimit';
import { resolveBusinessActor } from '@/lib/businessTeam/teamActor.server';
import {
  businessVerifyPath,
  normalizeBusinessEntityType,
  type BusinessVerifyPath,
} from '@/lib/businessEntityType';
import {
  cashfreeCreateDigilockerUrl,
  cashfreeDigilockerDocument,
  cashfreeDigilockerStatus,
  cashfreeVerify,
  cashfreeVerifyCin,
  CashfreeKybError,
  type CashfreeGstinResult,
  type CashfreePanResult,
  type CashfreeUdyamResult,
} from '@/lib/kyb/cashfree.server';
import {
  anyNameMatches,
  businessNamesMatch,
  cashfreePersonName,
  hashPan,
  maskPan,
  normalizeCin,
  normalizeDob,
  normalizeGstin,
  normalizePan,
  normalizeUdyam,
  panNameMatchAccepted,
} from '@/lib/kyb/ids';
import {
  cashfreePanTypeFitsEntity,
  entityPanMismatchMessage,
  panCodeAllowedForEntity,
  panCodeLabel,
  panFromGstin,
  panHolderCode,
} from '@/lib/kyb/entityPan';
import { toPublicError } from '@/lib/errors/publicError';
import {
  detectFamousBrandName,
  findDuplicateVerifiedId,
  gstCityMatchesListing,
  holdMessage,
  type KycHoldReason,
} from '@/lib/kyb/kycGuards';

export type KybMethod = 'pan' | 'udyam' | 'gstin' | 'cin';
export type KybSnapshot = {
  kycStatus: string;
  kycMethod: string | null;
  kycLegalName: string | null;
  panMasked: string | null;
  udyamNumber: string | null;
  gstin: string | null;
  gstLegalName: string | null;
  gstStatus: string | null;
  cinNumber: string | null;
  ownerKycStatus: string | null;
  ownerKycName: string | null;
  ownerKycDob: string | null;
  kycDirectorDin: string | null;
  entityType: string | null;
  verifyPath: BusinessVerifyPath;
  verified: boolean;
  ownerVerified: boolean;
  message: string;
};

export type KybResult =
  | ({ success: true } & KybSnapshot)
  | { success: false; error: string; code?: undefined };

export type DigilockerStartResult =
  | {
      success: true;
      url: string;
      verificationId: string;
      message: string;
    }
  | { success: false; error: string };

type BusinessKybRow = {
  id: string;
  fullName: string | null;
  owner_name: string | null;
  businessName: string | null;
  displayName: string | null;
  entityType: string | null;
  city: string | null;
  state: string | null;
  kycStatus: string | null;
  panMasked: string | null;
  udyamNumber: string | null;
  gstin: string | null;
  gstLegalName: string | null;
  gstStatus: string | null;
  gstCity: string | null;
  gstState: string | null;
  cinNumber: string | null;
  kycMethod: string | null;
  kycLegalName: string | null;
  kycHoldReason: string | null;
  ownerKycStatus: string | null;
  ownerKycName: string | null;
  ownerKycDob: string | null;
  ownerKycVerificationId: string | null;
  ownerKycReferenceId: string | null;
  kycDirectorDin: string | null;
  panHash: string | null;
};

const KYB_COLUMNS =
  'id, fullName, owner_name, businessName, displayName, entityType, city, state, kycStatus, isFinderBVerified, panMasked, panHash, udyamNumber, gstin, gstLegalName, gstStatus, gstCity, gstState, cinNumber, kycMethod, kycLegalName, kycHoldReason, ownerKycStatus, ownerKycName, ownerKycDob, ownerKycVerificationId, ownerKycReferenceId, kycDirectorDin';

function verifiedStatus(status: string | null | undefined): boolean {
  const value = (status || '').toLowerCase();
  return value === 'verified' || value === 'approved';
}

function ownerVerifiedStatus(status: string | null | undefined): boolean {
  return (status || '').toLowerCase() === 'verified';
}

function siteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '') ||
    process.env.SITE_URL?.trim().replace(/\/$/, '') ||
    'https://finderb.in'
  );
}

/** Legal listing name + owner only — never displayName / login fullName. */
function legalNameCandidates(row: BusinessKybRow): string[] {
  return [row.businessName, row.owner_name].filter(
    (name): name is string => Boolean(name && name.trim()),
  );
}

function panCandidates(row: BusinessKybRow): string[] {
  const names = [row.ownerKycName, row.owner_name, row.businessName].filter(
    (name): name is string => Boolean(name && name.trim()),
  );
  return names;
}

function snapshotOf(row: BusinessKybRow, message: string): KybSnapshot {
  const verified = verifiedStatus(row.kycStatus);
  return {
    kycStatus: row.kycStatus || 'pending',
    kycMethod: row.kycMethod,
    kycLegalName: row.kycLegalName,
    panMasked: row.panMasked,
    udyamNumber: row.udyamNumber,
    gstin: row.gstin,
    gstLegalName: row.gstLegalName,
    gstStatus: row.gstStatus,
    cinNumber: row.cinNumber,
    ownerKycStatus: row.ownerKycStatus,
    ownerKycName: row.ownerKycName,
    ownerKycDob: row.ownerKycDob,
    kycDirectorDin: row.kycDirectorDin,
    entityType: row.entityType,
    verifyPath: businessVerifyPath(row.entityType),
    verified,
    ownerVerified: ownerVerifiedStatus(row.ownerKycStatus),
    message,
  };
}

/** Company CIN auto-tick needs DigiLocker DOB to bind the same person as MCA director. */
function needsCompanyDirectorDob(row: BusinessKybRow): boolean {
  return businessVerifyPath(row.entityType) === 'company_cin' && !normalizeDob(row.ownerKycDob);
}

/** Map DB/schema failures to a user-safe message. Log the real cause for ops. */
function storageError(message: string): string | null {
  if (/schema cache|could not find|column .* does not exist/i.test(message)) {
    console.error('[kyb] Business table schema/cache issue:', message);
    return 'Business verification is temporarily unavailable. Please try again in a few minutes.';
  }
  return null;
}

function panNameAccepted(result: CashfreePanResult, candidates: string[]): boolean {
  return anyNameMatches(result.registered_name || '', candidates);
}

async function loadRow(businessId: string): Promise<BusinessKybRow> {
  const supabase = createServiceClient();
  if (!supabase) throw new Error('Business verification is unavailable right now.');
  const { data, error } = await supabase.from('Business').select(KYB_COLUMNS).eq('id', businessId).maybeSingle();
  if (error) {
    const friendly = storageError(error.message || '');
    throw new Error(friendly || 'Could not load this business.');
  }
  if (!data) throw new Error('Business not found.');
  return data as BusinessKybRow;
}

async function saveRow(businessId: string, patch: Record<string, unknown>): Promise<BusinessKybRow> {
  const supabase = createServiceClient();
  if (!supabase) throw new Error('Business verification is unavailable right now.');
  const { data, error } = await supabase
    .from('Business')
    .update({ ...patch, updatedAt: new Date().toISOString() })
    .eq('id', businessId)
    .select(KYB_COLUMNS)
    .single();
  if (error || !data) {
    const friendly = storageError(error?.message || '');
    throw new Error(friendly || 'Could not save the verification result.');
  }
  revalidatePath('/business');
  revalidatePath(`/business/kyc/${businessId}`);
  return data as BusinessKybRow;
}

function verificationId(businessId: string, prefix = 'fb'): string {
  return `${prefix}${businessId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)}${Date.now().toString(36)}`.slice(
    0,
    50,
  );
}

/** Grant tick, or hold for review on brand / duplicate / GST city mismatch. */
async function finalizeBusinessVerification(
  row: BusinessKybRow,
  patch: Record<string, unknown>,
  successMessage: string,
): Promise<KybResult> {
  const nextPan = (patch.panMasked as string | undefined) || row.panMasked;
  const nextPanHash = (patch.panHash as string | undefined) || row.panHash;
  const nextGstin = (patch.gstin as string | undefined) || row.gstin;
  const nextCin = (patch.cinNumber as string | undefined) || row.cinNumber;
  const nextUdyam = (patch.udyamNumber as string | undefined) || row.udyamNumber;
  const nextLegal =
    (patch.kycLegalName as string | undefined) ||
    (patch.businessName as string | undefined) ||
    row.businessName;
  const nextDisplay = row.displayName;

  const brand = detectFamousBrandName(nextLegal, nextDisplay, row.businessName, row.displayName);
  if (brand) {
    const saved = await saveRow(row.id, {
      ...patch,
      kycStatus: 'pending_review',
      isFinderBVerified: false,
      kycHoldReason: 'brand_name' satisfies KycHoldReason,
    });
    return {
      success: true,
      ...snapshotOf(saved, holdMessage('brand_name', brand)),
    };
  }

  const duplicate = await findDuplicateVerifiedId({
    businessId: row.id,
    panHash: nextPanHash,
    panMasked: nextPanHash ? null : nextPan,
    gstin: nextGstin,
    cinNumber: nextCin,
    udyamNumber: nextUdyam,
  });
  if (duplicate.status === 'unavailable') {
    const saved = await saveRow(row.id, {
      ...patch,
      kycStatus: 'pending_review',
      isFinderBVerified: false,
      kycHoldReason: 'duplicate_check_unavailable' satisfies KycHoldReason,
    });
    return {
      success: true,
      ...snapshotOf(saved, holdMessage('duplicate_check_unavailable')),
    };
  }
  if (duplicate.hit) {
    const saved = await saveRow(row.id, {
      ...patch,
      kycStatus: 'pending_review',
      isFinderBVerified: false,
      kycHoldReason: 'duplicate_id' satisfies KycHoldReason,
    });
    return {
      success: true,
      ...snapshotOf(saved, holdMessage('duplicate_id', duplicate.hit.field)),
    };
  }

  const gstinForCheck = nextGstin || row.gstin;
  const gstCityForCheck = (patch.gstCity as string | undefined) || row.gstCity;
  const gstStateForCheck = (patch.gstState as string | undefined) || row.gstState;
  if (gstinForCheck && (row.city || gstCityForCheck)) {
    const cityOk = gstCityMatchesListing({
      listingCity: row.city,
      listingState: row.state,
      gstCity: gstCityForCheck,
      gstState: gstStateForCheck,
    });
    if (!cityOk) {
      const saved = await saveRow(row.id, {
        ...patch,
        kycStatus: 'pending_review',
        isFinderBVerified: false,
        kycHoldReason: 'gst_city_mismatch' satisfies KycHoldReason,
      });
      return {
        success: true,
        ...snapshotOf(saved, holdMessage('gst_city_mismatch')),
      };
    }
  }

  const saved = await saveRow(row.id, {
    ...patch,
    kycStatus: 'verified',
    isFinderBVerified: true,
    kycHoldReason: null,
  });
  return {
    success: true,
    ...snapshotOf(saved, successMessage),
  };
}

function requireOwnerKyc(row: BusinessKybRow): KybResult | null {
  if (ownerVerifiedStatus(row.ownerKycStatus) && row.ownerKycName?.trim()) return null;
  return {
    success: false,
    error: 'Verify the owner with DigiLocker first, then continue with the business check.',
  };
}

function requireEntityType(row: BusinessKybRow): KybResult | null {
  if (normalizeBusinessEntityType(row.entityType)) return null;
  return {
    success: false,
    error: 'Select your business type before continuing verification.',
  };
}

/** One-time set for listings that registered before entityType existed. Locked after save. */
export async function setEntityTypeForKyc(
  businessId: string,
  entityTypeRaw: string,
): Promise<KybResult> {
  try {
    const actor = await resolveBusinessActor(businessId);
    if (!actor.ok) return { success: false, error: actor.error };
    if (!actor.isOwner) return { success: false, error: 'Only the business owner can set the business type.' };

    const entityType = normalizeBusinessEntityType(entityTypeRaw);
    if (!entityType) {
      return { success: false, error: 'Choose a valid business type.' };
    }

    const row = await loadRow(businessId);
    if (normalizeBusinessEntityType(row.entityType)) {
      return {
        success: false,
        error: 'Business type is already set and cannot be changed here. Contact support if it is wrong.',
      };
    }

    const saved = await saveRow(businessId, { entityType });
    revalidatePath(`/business/kyc/${businessId}`);
    revalidatePath('/business/dashboard');
    return {
      success: true,
      ...snapshotOf(saved, 'Business type saved. Continue verification.'),
    };
  } catch (error) {
    return { success: false, error: toPublicError(error, 'Could not save the business type.') };
  }
}

export async function startOwnerDigilocker(businessId: string): Promise<DigilockerStartResult> {
  try {
    const actor = await resolveBusinessActor(businessId);
    if (!actor.ok) return { success: false, error: actor.error };
    if (!actor.isOwner) return { success: false, error: 'Only the business owner can verify this listing.' };

    const limit = enforceRateLimitForKey(`kyb-owner:${businessId}`, 'kyb');
    if (!limit.allowed) {
      return {
        success: false,
        error: `Too many verification attempts. Please try again in ${limit.retryAfterSec} seconds.`,
      };
    }

    const row = await loadRow(businessId);
    if (!normalizeBusinessEntityType(row.entityType)) {
      return {
        success: false,
        error: 'Select your business type before continuing with DigiLocker.',
      };
    }
    const refreshDob = needsCompanyDirectorDob(row);
    if (ownerVerifiedStatus(row.ownerKycStatus) && row.ownerKycName?.trim() && !refreshDob) {
      return {
        success: false,
        error: `Owner is already verified as ${row.ownerKycName}.`,
      };
    }

    const id = verificationId(businessId, 'own');
    const redirectUrl = `${siteOrigin()}/business/kyc/${businessId}?ownerKyc=return`;
    const created = await cashfreeCreateDigilockerUrl({
      verificationId: id,
      redirectUrl,
      userFlow: 'signin',
    });
    if (!created.url) {
      return { success: false, error: 'Could not start DigiLocker. Try again in a minute.' };
    }

    await saveRow(businessId, {
      ownerKycVerificationId: id,
      ownerKycReferenceId:
        created.reference_id != null ? String(created.reference_id) : row.ownerKycReferenceId,
      ownerKycStatus: row.ownerKycStatus || 'pending',
    });

    return {
      success: true,
      url: created.url,
      verificationId: id,
      message: 'Open DigiLocker, approve document sharing, then return here.',
    };
  } catch (error) {
    if (error instanceof CashfreeKybError) return { success: false, error: error.message };
    return { success: false, error: toPublicError(error, 'Could not start DigiLocker.') };
  }
}

export async function completeOwnerDigilocker(businessId: string): Promise<KybResult> {
  try {
    const actor = await resolveBusinessActor(businessId);
    if (!actor.ok) return { success: false, error: actor.error };
    if (!actor.isOwner) return { success: false, error: 'Only the business owner can verify this listing.' };

    const limit = enforceRateLimitForKey(`kyb-owner-complete:${businessId}`, 'kyb');
    if (!limit.allowed) {
      return {
        success: false,
        error: `Too many verification attempts. Please try again in ${limit.retryAfterSec} seconds.`,
      };
    }

    const row = await loadRow(businessId);
    const refreshDob = needsCompanyDirectorDob(row);
    if (ownerVerifiedStatus(row.ownerKycStatus) && row.ownerKycName?.trim() && !refreshDob) {
      return {
        success: true,
        ...snapshotOf(row, `Owner already verified as ${row.ownerKycName}.`),
      };
    }
    const entityGate = requireEntityType(row);
    if (entityGate) return entityGate;

    const verificationIdValue = (row.ownerKycVerificationId || '').trim();
    if (!verificationIdValue) {
      return {
        success: false,
        error: refreshDob
          ? 'Start DigiLocker again to finish owner verification.'
          : 'Start DigiLocker verification first.',
      };
    }

    const status = await cashfreeDigilockerStatus(
      verificationIdValue,
      row.ownerKycReferenceId,
    );
    const state = (status.status || '').toUpperCase();
    if (state === 'PENDING') {
      return {
        success: false,
        error: 'DigiLocker is still pending. Finish the consent screen, then tap Continue.',
      };
    }
    if (state === 'EXPIRED') {
      return { success: false, error: 'That DigiLocker link expired. Start owner verification again.' };
    }
    if (state === 'CONSENT_DENIED') {
      return { success: false, error: 'DigiLocker consent was denied. Start again and allow document sharing.' };
    }
    if (state !== 'AUTHENTICATED') {
      return {
        success: false,
        error: `DigiLocker status is ${status.status || 'unknown'}. Finish consent, then try again.`,
      };
    }

    let referenceId: string | null =
      status.reference_id != null ? String(status.reference_id) : row.ownerKycReferenceId;

    const consent = (status.document_consent || []).map((item) => String(item).toUpperCase());
    const eaadhaar = String(status.user_details?.eaadhaar || '').toUpperCase();

    // Status payload often already includes the DigiLocker profile name + DOB.
    let personName = cashfreePersonName(status.user_details?.name || '');
    let personDob = normalizeDob(status.user_details?.dob || '');
    let lastDocError = '';

    const pickDocName = (doc: {
      name?: string;
      full_name?: string;
      registered_name?: string;
      status?: string;
      message?: string;
    }) =>
      cashfreePersonName(doc.name || doc.full_name || doc.registered_name || '');

    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    async function fetchDocWithRetry(documentType: 'AADHAAR' | 'PAN') {
      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return await cashfreeDigilockerDocument(documentType, verificationIdValue, referenceId);
        } catch (error) {
          lastError = error;
          const pending =
            error instanceof CashfreeKybError && error.code === 'digilocker_pending';
          if (!pending || attempt === 1) break;
          await sleep(1500 * (attempt + 1));
        }
      }
      throw lastError instanceof Error ? lastError : new Error('Document fetch failed.');
    }

    // Prefer Aadhaar: name + DOB bind the person for company director matching.
    if (eaadhaar !== 'N' && (consent.length === 0 || consent.includes('AADHAAR'))) {
      try {
        const aadhaar = await fetchDocWithRetry('AADHAAR');
        if (aadhaar.reference_id != null) referenceId = String(aadhaar.reference_id);
        const docStatus = (aadhaar.status || '').toUpperCase();
        if (docStatus === 'AADHAAR_NOT_LINKED') {
          lastDocError =
            'Aadhaar is not linked in DigiLocker. Open DigiLocker, link Aadhaar, then start verification again with a new link.';
        } else {
          if (!personName) personName = pickDocName(aadhaar);
          if (!personDob) {
            personDob = normalizeDob(aadhaar.dob || aadhaar.date_of_birth || '');
          }
          if (!personName && aadhaar.message) lastDocError = aadhaar.message;
        }
      } catch (error) {
        lastDocError =
          error instanceof CashfreeKybError
            ? error.message
            : error instanceof Error
              ? error.message
              : 'Aadhaar document fetch failed.';
      }
    }

    if (!personName && (consent.length === 0 || consent.includes('PAN'))) {
      try {
        const panDoc = await fetchDocWithRetry('PAN');
        if (panDoc.reference_id != null) referenceId = String(panDoc.reference_id);
        personName = pickDocName(panDoc);
        if (!personDob) {
          personDob = normalizeDob(panDoc.dob || panDoc.date_of_birth || '');
        }
        if (!personName && panDoc.message) lastDocError = panDoc.message;
      } catch (error) {
        if (!lastDocError) {
          lastDocError =
            error instanceof CashfreeKybError
              ? error.message
              : error instanceof Error
                ? error.message
                : 'PAN document fetch failed.';
        }
      }
    }

    if (!personName) {
      if (eaadhaar === 'N') {
        return {
          success: false,
          error:
            'Aadhaar is not linked in this DigiLocker account. Open DigiLocker, link Aadhaar, then continue with DigiLocker again for a fresh link.',
        };
      }
      return {
        success: false,
        error: toPublicError(
          lastDocError,
          'Could not read a name from DigiLocker. Allow Aadhaar/PAN sharing on the consent screen, then start again.',
        ),
      };
    }

    const path = businessVerifyPath(row.entityType);
    if (path === 'company_cin' && !personDob) {
      return {
        success: false,
        error:
          'Company verification needs DigiLocker Aadhaar so we can match your date of birth to the MCA director record. Link Aadhaar, allow sharing, and start DigiLocker again.',
      };
    }

    const listingOwner = (row.owner_name || '').trim();
    const ownerMatches = !listingOwner || businessNamesMatch(personName, listingOwner);
    if (listingOwner && !ownerMatches) {
      return {
        success: false,
        error: `Name from Aadhaar: ${personName}. This does not match the owner details on this account.`,
      };
    }

    // After a failed/revoked business check, DigiLocker success should reopen the
    // business-ID steps (PAN / Udyam / CIN) instead of leaving status stuck.
    const prior = (row.kycStatus || '').toLowerCase();
    const nextStatus = verifiedStatus(row.kycStatus)
      ? row.kycStatus
      : path === 'manual_only'
        ? 'owner_verified'
        : prior === 'revoked' || prior === 'rejected'
          ? 'pending'
          : row.kycStatus || 'pending';
    // entity_id / proprietor_id / company_cin keep pending so Step 2 can grant the tick.

    const saved = await saveRow(businessId, {
      ownerKycStatus: 'verified',
      ownerKycName: personName,
      ownerKycDob: personDob,
      ownerKycVerifiedAt: new Date().toISOString(),
      ownerKycReferenceId: referenceId,
      // Only fill empty owner_name — never overwrite via DigiLocker apply-flow.
      ...(listingOwner ? {} : { owner_name: personName }),
      kycStatus: nextStatus,
      isFinderBVerified: verifiedStatus(nextStatus) ? true : false,
    });

    const matchLine = listingOwner
      ? `Name from Aadhaar: ${personName}. This matches the owner details on this account.`
      : `Name from Aadhaar: ${personName}. Saved as the owner name on this account.`;
    const followUp =
      path === 'manual_only'
        ? 'This business type needs FinderB support for the public tick.'
        : path === 'entity_id'
          ? 'Continue with the entity PAN or GSTIN on the next screen.'
          : 'Continue with the next step on screen.';

    return {
      success: true,
      ...snapshotOf(saved, `${matchLine} ${followUp}`),
    };
  } catch (error) {
    if (error instanceof CashfreeKybError) return { success: false, error: error.message };
    return { success: false, error: toPublicError(error, 'Owner verification failed.') };
  }
}

export async function verifyBusinessKyb(
  businessId: string,
  method: KybMethod,
  rawValue: string,
): Promise<KybResult> {
  try {
    const actor = await resolveBusinessActor(businessId);
    if (!actor.ok) return { success: false, error: actor.error };
    if (!actor.isOwner) return { success: false, error: 'Only the business owner can verify this listing.' };

    const limit = enforceRateLimitForKey(`kyb:${businessId}`, 'kyb');
    if (!limit.allowed) {
      return {
        success: false,
        error: `Too many verification attempts. Please try again in ${limit.retryAfterSec} seconds.`,
      };
    }

    const row = await loadRow(businessId);
    const entityGate = requireEntityType(row);
    if (entityGate) return entityGate;
    const path = businessVerifyPath(row.entityType);
    const candidates = legalNameCandidates(row);
    if (!candidates.length) {
      return {
        success: false,
        error: 'Add the owner name and legal business name before verifying.',
      };
    }

    const ownerGate = requireOwnerKyc(row);
    if (ownerGate) return ownerGate;

    if (method === 'gstin') return await attachGstin(row, rawValue, candidates);

    if (method === 'cin') {
      if (path !== 'company_cin') {
        return {
          success: false,
          error: 'CIN verification is only for private / public limited companies.',
        };
      }
      return await verifyCin(row, rawValue, candidates);
    }

    if (path === 'company_cin') {
      return {
        success: false,
        error: 'For companies, enter the CIN to continue verification.',
      };
    }

    if (path === 'manual_only') {
      return {
        success: false,
        error:
          'This business type needs FinderB support for the public tick. Owner verification is done — contact support, or an admin can mark the business verified after a check. You can still save a GSTIN.',
      };
    }

    if (path === 'entity_id') {
      if (method === 'pan') return await verifyEntityPan(row, rawValue, candidates);
      if (method === 'udyam') {
        const entity = normalizeBusinessEntityType(row.entityType);
        if (entity !== 'partnership') {
          return {
            success: false,
            error: 'Udyam verification on this path is for partnership firms. Use entity PAN or GSTIN.',
          };
        }
        return await verifyUdyam(row, rawValue, candidates, { requireOwnerNameMatch: false });
      }
      return { success: false, error: 'Choose entity PAN or GSTIN to continue.' };
    }

    if (method === 'pan') return await verifyPan(row, rawValue, candidates);
    if (method === 'udyam') return await verifyUdyam(row, rawValue, candidates);
    return { success: false, error: 'Choose a valid verification method.' };
  } catch (error) {
    if (error instanceof CashfreeKybError) return { success: false, error: error.message };
    return { success: false, error: toPublicError(error, 'Verification failed.') };
  }
}

async function verifyPan(
  row: BusinessKybRow,
  rawValue: string,
  candidates: string[],
): Promise<KybResult> {
  const pan = normalizePan(rawValue);
  if (!pan) return { success: false, error: 'Enter a valid PAN, for example ABCDE1234F.' };
  const masked = maskPan(pan);
  if (verifiedStatus(row.kycStatus) && row.panMasked === masked) {
    return {
      success: true,
      ...snapshotOf(row, 'This PAN is already verified for the listing.'),
    };
  }

  const panNames = panCandidates(row);
  if (!panNames.length) {
    return {
      success: false,
      error: 'Add the owner name and legal business name before verifying with PAN.',
    };
  }

  const providedName = cashfreePersonName(
    (row.ownerKycName || '').trim() ||
      (row.owner_name || '').trim() ||
      (row.businessName || '').trim() ||
      panNames[0] ||
      '',
  );
  const result = await cashfreeVerify<CashfreePanResult>('/pan', { pan, name: providedName });
  const registered = (result.registered_name || '').trim();
  const panValid = result.valid === true && (result.pan_status || 'VALID').toUpperCase() === 'VALID';
  const panType = String(result.type || '').toLowerCase();
  // Proprietorship path must use an individual PAN — company/firm PANs belong on other entity types.
  if (
    panValid &&
    panType &&
    !/individual|person|proprietor/.test(panType) &&
    /company|firm|trust|huf|llp|aop|boi|local|govt|government/.test(panType)
  ) {
    return {
      success: false,
      error:
        'This PAN is not an individual PAN. Select the correct business type, or use the owner’s personal PAN.',
    };
  }
  const matched =
    panValid &&
    panNameAccepted(result, panNames) &&
    panNameMatchAccepted(result);
  if (!matched) {
    if (!panValid || !registered) {
      return { success: false, error: 'This PAN could not be verified. Check the number and try again.' };
    }
    return {
      success: false,
      error: 'The name on this PAN does not match the owner details on this account.',
    };
  }

  // Proprietor: DigiLocker person should align with PAN registered name.
  if (row.ownerKycName && !businessNamesMatch(registered, row.ownerKycName)) {
    return {
      success: false,
      error:
        'This PAN does not match the DigiLocker-verified owner. Use the owner’s PAN, or re-do DigiLocker as the owner.',
    };
  }

  const panFingerprint = hashPan(pan);
  return finalizeBusinessVerification(
    row,
    {
      kycMethod: 'pan',
      kycLegalName: registered || providedName,
      kycVerifiedAt: new Date().toISOString(),
      kycReferenceId: result.reference_id != null ? String(result.reference_id) : null,
      panMasked: masked,
      panHash: panFingerprint,
    },
    `Business verified as ${registered || providedName}.`,
  );
}

async function verifyUdyam(
  row: BusinessKybRow,
  rawValue: string,
  candidates: string[],
  options?: { requireOwnerNameMatch?: boolean },
): Promise<KybResult> {
  const requireOwnerNameMatch = options?.requireOwnerNameMatch !== false;
  const udyam = normalizeUdyam(rawValue);
  if (!udyam) return { success: false, error: 'Enter a Udyam number like UDYAM-UP-43-1234567.' };
  if (verifiedStatus(row.kycStatus) && (row.udyamNumber || '').toUpperCase() === udyam) {
    return { success: true, ...snapshotOf(row, 'This Udyam registration is already verified for the listing.') };
  }

  const result = await cashfreeVerify<CashfreeUdyamResult>('/udyam', {
    verification_id: verificationId(row.id),
    udyam,
  });
  const status = (result.status || '').toUpperCase();
  const enterprise = (result.enterprise_name || '').trim();
  if (status === 'UDYAM_IS_CANCELLED') {
    return { success: false, error: 'This Udyam registration is cancelled, so it cannot verify the listing.' };
  }
  if (status !== 'SUCCESS' || !enterprise) {
    return { success: false, error: 'This Udyam number could not be found. Check it and try again.' };
  }
  const listingMatched = candidates.some((name) => businessNamesMatch(enterprise, name));
  if (!listingMatched) {
    return {
      success: false,
      error: 'The name on this Udyam registration does not match the legal business name on this account.',
    };
  }

  if (requireOwnerNameMatch) {
    const ownerName = (row.ownerKycName || '').trim();
    if (!ownerName || !businessNamesMatch(enterprise, ownerName)) {
      return {
        success: false,
        error:
          'The DigiLocker-verified owner name does not match this Udyam registration. Only the owner named on Udyam can verify this listing.',
      };
    }
  }

  return finalizeBusinessVerification(
    row,
    {
      kycMethod: 'udyam',
      kycLegalName: enterprise,
      kycVerifiedAt: new Date().toISOString(),
      kycReferenceId: result.reference_id != null ? String(result.reference_id) : null,
      udyamNumber: result.udyam_number || udyam,
    },
    `Business verified as ${enterprise}.`,
  );
}

/** Firm / LLP / trust-style entity PAN (not individual). DigiLocker owner already gated. */
async function verifyEntityPan(
  row: BusinessKybRow,
  rawValue: string,
  candidates: string[],
): Promise<KybResult> {
  const pan = normalizePan(rawValue);
  if (!pan) return { success: false, error: 'Enter a valid PAN, for example ABCDE1234F.' };
  const masked = maskPan(pan);
  if (verifiedStatus(row.kycStatus) && row.panMasked === masked) {
    return {
      success: true,
      ...snapshotOf(row, 'This PAN is already verified for the listing.'),
    };
  }

  const code = panHolderCode(pan);
  if (!panCodeAllowedForEntity(row.entityType, pan)) {
    return {
      success: false,
      error: `${entityPanMismatchMessage(row.entityType)} (this PAN looks like ${panCodeLabel(code)}).`,
    };
  }

  const listingNames = [row.businessName, ...candidates].filter(
    (name): name is string => Boolean(name && name.trim()),
  );
  if (!listingNames.length) {
    return {
      success: false,
      error: 'Add the legal business name before verifying with the entity PAN.',
    };
  }

  const providedName = cashfreePersonName((row.businessName || listingNames[0] || '').trim());
  const result = await cashfreeVerify<CashfreePanResult>('/pan', { pan, name: providedName });
  const registered = (result.registered_name || '').trim();
  const panValid = result.valid === true && (result.pan_status || 'VALID').toUpperCase() === 'VALID';
  if (!panValid || !registered) {
    return { success: false, error: 'This PAN could not be verified. Check the number and try again.' };
  }
  if (!cashfreePanTypeFitsEntity(row.entityType, result.type)) {
    return { success: false, error: entityPanMismatchMessage(row.entityType) };
  }
  const matched =
    anyNameMatches(registered, listingNames) && panNameMatchAccepted(result);
  if (!matched) {
    return {
      success: false,
      error: 'The name on this entity PAN does not match the legal business name on this account.',
    };
  }

  const panFingerprint = hashPan(pan);
  return finalizeBusinessVerification(
    row,
    {
      kycMethod: 'pan',
      kycLegalName: registered,
      kycVerifiedAt: new Date().toISOString(),
      kycReferenceId: result.reference_id != null ? String(result.reference_id) : null,
      panMasked: masked,
      panHash: panFingerprint,
    },
    `Business verified as ${registered}.`,
  );
}

async function verifyCin(
  row: BusinessKybRow,
  rawValue: string,
  candidates: string[],
): Promise<KybResult> {
  const cin = normalizeCin(rawValue);
  if (!cin) {
    return {
      success: false,
      error: 'Enter a valid 21-character CIN (Ministry of Corporate Affairs).',
    };
  }

  const result = await cashfreeVerifyCin(verificationId(row.id, 'cin'), cin);
  if ((result.status || '').toUpperCase() !== 'VALID') {
    return { success: false, error: 'This CIN could not be verified. Check the number and try again.' };
  }

  const companyName = (result.company_name || '').trim();
  const cinStatus = (result.cin_status || '').toUpperCase();
  if (cinStatus && cinStatus !== 'ACTIVE') {
    return {
      success: false,
      error: `This company CIN status is ${result.cin_status}, so it cannot verify the listing.`,
    };
  }
  if (!companyName) {
    return { success: false, error: 'CIN lookup did not return a company name.' };
  }

  const companyMatched = candidates.some((name) => businessNamesMatch(companyName, name));
  if (!companyMatched) {
    return {
      success: false,
      error: 'The company name on MCA does not match the legal business name on this account.',
    };
  }

  const ownerName = (row.ownerKycName || row.owner_name || '').trim();
  const ownerDob = normalizeDob(row.ownerKycDob);
  if (!ownerDob) {
    return {
      success: false,
      error:
        'Company verification needs your DigiLocker date of birth (from Aadhaar). Complete DigiLocker with Aadhaar linked, then try CIN again.',
    };
  }

  const directors = Array.isArray(result.director_details) ? result.director_details : [];
  const nameHits = directors.filter(
    (director) => director?.name && businessNamesMatch(director.name, ownerName),
  );
  if (!nameHits.length) {
    return {
      success: false,
      error:
        'Your DigiLocker-verified name is not listed as a director on this CIN. Only a director can verify this company listing.',
    };
  }

  const directorHit = nameHits.find((director) => {
    const directorDob = normalizeDob(director.dob);
    return Boolean(directorDob && directorDob === ownerDob);
  });

  if (!directorHit) {
    const missingDob = nameHits.every((director) => !normalizeDob(director.dob));
    if (missingDob) {
      return {
        success: false,
        error:
          'MCA did not return a date of birth for the matching director name, so FinderB cannot auto-verify. Contact support for a manual check.',
      };
    }
    return {
      success: false,
      error:
        'A director with your name exists, but the date of birth does not match your DigiLocker Aadhaar. Same-name people cannot verify this company.',
    };
  }

  return finalizeBusinessVerification(
    row,
    {
      kycMethod: 'cin',
      kycLegalName: companyName,
      kycVerifiedAt: new Date().toISOString(),
      kycReferenceId: result.reference_id != null ? String(result.reference_id) : null,
      cinNumber: result.cin || cin,
      kycDirectorDin: directorHit.din || null,
    },
    `Business verified as ${companyName}. Matched director ${cashfreePersonName(directorHit.name || ownerName)} (DIN ${directorHit.din || '—'}) by name and date of birth.`,
  );
}

async function attachGstin(
  row: BusinessKybRow,
  rawValue: string,
  candidates: string[],
): Promise<KybResult> {
  const gstin = normalizeGstin(rawValue);
  if (!gstin) return { success: false, error: 'Enter a valid 15-character GSTIN.' };
  if ((row.gstin || '').toUpperCase() === gstin && (row.gstStatus || '').toLowerCase() === 'active') {
    return { success: true, ...snapshotOf(row, 'This GSTIN is already saved on the listing.') };
  }

  const result = await cashfreeVerify<CashfreeGstinResult>('/gstin', {
    GSTIN: gstin,
    business_name: cashfreePersonName(row.businessName || ''),
  });
  const legal = (result.legal_name_of_business || '').trim();
  const active = (result.gst_in_status || '').toLowerCase() === 'active';
  if (!active) {
    return { success: false, error: 'This GSTIN is not active, so it was not saved.' };
  }
  const matched = anyNameMatches(legal, candidates);
  if (!matched) {
    return {
      success: false,
      error: 'This GSTIN is active, but the registered name does not match the listing legal name.',
    };
  }

  const path = businessVerifyPath(row.entityType);
  const split = result.principal_place_split_address || {};
  const gstCity = (split.city || split.location || split.district || '').trim() || null;
  const gstState = (split.state || '').trim() || null;
  const cityOk = gstCityMatchesListing({
    listingCity: row.city,
    listingState: row.state,
    gstCity,
    gstDistrict: split.district,
    gstState,
    gstAddress: result.principal_place_address,
  });

  const duplicate = await findDuplicateVerifiedId({
    businessId: row.id,
    gstin,
  });

  const gstPan = panFromGstin(gstin);
  const gstPanOk =
    path === 'entity_id' && gstPan ? panCodeAllowedForEntity(row.entityType, gstPan) : false;

  // Partnership / LLP / Other: DigiLocker + matching GSTIN whose embedded PAN type fits the entity
  // can grant the public tick (no LLPIN/MCA partner API available on Cashfree).
  if (
    path === 'entity_id' &&
    ownerVerifiedStatus(row.ownerKycStatus) &&
    !verifiedStatus(row.kycStatus) &&
    gstPanOk &&
    cityOk &&
    duplicate.status === 'ok' &&
    !duplicate.hit
  ) {
    return finalizeBusinessVerification(
      row,
      {
        kycMethod: 'gstin',
        kycLegalName: legal,
        kycVerifiedAt: new Date().toISOString(),
        kycReferenceId: result.reference_id != null ? String(result.reference_id) : null,
        gstin,
        gstLegalName: legal,
        gstStatus: 'Active',
        gstCity,
        gstState,
        ...(gstPan
          ? { panMasked: maskPan(gstPan), panHash: hashPan(gstPan) }
          : {}),
      },
      `Business verified as ${legal} via GSTIN.`,
    );
  }

  if (path === 'entity_id' && gstPan && !gstPanOk) {
    return {
      success: false,
      error: `${entityPanMismatchMessage(row.entityType)} The PAN inside this GSTIN looks like ${panCodeLabel(panHolderCode(gstPan))}.`,
    };
  }

  const patch: Record<string, unknown> = {
    gstin,
    gstLegalName: legal,
    gstStatus: 'Active',
    gstCity,
    gstState,
  };

  if (duplicate.status === 'unavailable') {
    patch.kycStatus = 'pending_review';
    patch.isFinderBVerified = false;
    patch.kycHoldReason = 'duplicate_check_unavailable' satisfies KycHoldReason;
  } else if (duplicate.hit) {
    patch.kycStatus = 'pending_review';
    patch.isFinderBVerified = false;
    patch.kycHoldReason = 'duplicate_id' satisfies KycHoldReason;
  } else if (!cityOk) {
    patch.kycStatus = 'pending_review';
    patch.isFinderBVerified = false;
    patch.kycHoldReason = 'gst_city_mismatch' satisfies KycHoldReason;
  } else if (
    path === 'manual_only' &&
    ownerVerifiedStatus(row.ownerKycStatus) &&
    !verifiedStatus(row.kycStatus)
  ) {
    patch.kycStatus = 'pending_review';
    patch.kycHoldReason = null;
  } else if (row.kycHoldReason === 'gst_city_mismatch' && cityOk) {
    patch.kycHoldReason = null;
  }

  const saved = await saveRow(row.id, patch);
  if (duplicate.status === 'unavailable') {
    return { success: true, ...snapshotOf(saved, holdMessage('duplicate_check_unavailable')) };
  }
  if (duplicate.hit) {
    return { success: true, ...snapshotOf(saved, holdMessage('duplicate_id', 'GSTIN')) };
  }
  if (!cityOk) {
    return { success: true, ...snapshotOf(saved, holdMessage('gst_city_mismatch')) };
  }
  const extra = verifiedStatus(saved.kycStatus)
    ? 'GSTIN saved.'
    : path === 'manual_only'
      ? 'GSTIN saved. Owner is verified — FinderB support can grant the public business tick after a check.'
      : path === 'company_cin'
        ? 'GSTIN saved. Enter the company CIN next to get the public tick.'
        : path === 'entity_id'
          ? 'GSTIN saved. If the entity PAN type did not match, use the correct entity PAN next.'
          : 'GSTIN saved. Continue with the next verification step.';
  return { success: true, ...snapshotOf(saved, extra) };
}

export function describeEntityKyc(entityType: string | null | undefined) {
  return {
    entityType: normalizeBusinessEntityType(entityType),
    verifyPath: businessVerifyPath(entityType),
  };
}
