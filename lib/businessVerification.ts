import { getMerchantSubscriptionStatus } from '@/lib/subscription/merchantSubscription';

/** Listing visibility — admin approval for appearing on FinderB search & public URLs. */
export function isListingLive(status?: string | null): boolean {
  return (status || '').trim().toLowerCase() === 'active';
}

export function getListingStatusLabel(status?: string | null): string {
  const normalized = (status || 'Pending').trim().toLowerCase();
  if (normalized === 'active') return 'Live on FinderB';
  if (normalized === 'pending' || normalized === 'ignored') return 'Pending admin review';
  if (normalized === 'rejected') return 'Listing rejected';
  if (normalized === 'inactive') return 'Listing inactive';
  return status || 'Pending admin review';
}

/** Identity KYC — separate from listing approval. Full business tick after entity rules pass. */
export function isKycVerified(kycStatus?: string | null): boolean {
  const status = (kycStatus || 'pending').toLowerCase();
  return status === 'approved' || status === 'verified';
}

export function isOwnerKycVerified(ownerKycStatus?: string | null): boolean {
  return (ownerKycStatus || '').toLowerCase() === 'verified';
}

/** After full business KYC, owner name and legal business name cannot be changed by the merchant. */
export function isKycIdentityLocked(kycStatus?: string | null): boolean {
  return isKycVerified(kycStatus);
}

/** After DigiLocker owner verify, owner name is locked even before the business tick. */
export function isOwnerNameLocked(input: {
  kycStatus?: string | null;
  ownerKycStatus?: string | null;
}): boolean {
  return isKycIdentityLocked(input.kycStatus) || isOwnerKycVerified(input.ownerKycStatus);
}

export const KYC_IDENTITY_LOCKED_MESSAGE =
  "This name can't be changed after verification. To update it, you'll have to contact the support team.";

export const OWNER_NAME_LOCKED_MESSAGE =
  "The owner name is locked after DigiLocker verification. Contact FinderB support if it needs a correction.";

export const ENTITY_TYPE_LOCKED_MESSAGE =
  'Business type cannot be changed after registration. Contact FinderB support if it was entered incorrectly.';

export function isKycInReview(kycStatus?: string | null): boolean {
  const status = (kycStatus || '').toLowerCase();
  return status === 'submitted' || status === 'pending_review' || status === 'owner_verified';
}

/**
 * Public trust badge (profile tick / “FinderB Verified”).
 * Identity can be confirmed on any plan. The green tick is a paid-plan benefit,
 * so Starter and lapsed plans do not show it.
 * Must NOT use admin listing approval (`isVerified` or `status`).
 */
export function hasPublicTrustBadge(business: {
  isFinderBVerified?: boolean | null;
  hasVerifiedBadge?: boolean | null;
  paymentStatus?: string | null;
  selectedPlan?: string | null;
  billingCycle?: string | null;
  planStartedAt?: string | Date | null;
  planExpiresAt?: string | Date | null;
  updatedAt?: string | Date | null;
  createdAt?: string | Date | null;
  paymentId?: string | null;
}): boolean {
  const identity = Boolean(business.isFinderBVerified || business.hasVerifiedBadge);
  if (!identity) return false;
  const knowsPlan =
    business.paymentStatus !== undefined ||
    business.selectedPlan !== undefined ||
    business.planExpiresAt !== undefined;
  if (!knowsPlan) return false;
  return getMerchantSubscriptionStatus(business).isActive;
}

export const KYC_OUTSOURCED_MESSAGE =
  'Verify the owner with DigiLocker first. Proprietorships then use PAN or Udyam; companies use CIN (director match). GSTIN is optional and never grants the tick alone.';
