'use server';

import { isTwoFactorHold, openMerchantPortalForUser } from '@/lib/auth/merchantPortal.server';
import { getSessionUserId } from '@/lib/security/session';

/** Open the merchant panel for the signed-in customer when that login owns a business. */
export async function openCurrentUserMerchantPortal() {
  const userId = await getSessionUserId();
  if (!userId) return { success: false as const };

  const linked = await openMerchantPortalForUser(userId);
  if (!linked) return { success: false as const };
  if (isTwoFactorHold(linked)) {
    return {
      success: false as const,
      twoFactor: true as const,
      ticket: linked.ticket || '',
      email: linked.email || '',
      error: linked.error || '',
    };
  }
  return { success: true as const, businessId: linked.id };
}
