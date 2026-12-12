import { PLAY_STORE_URL } from '@/lib/playStore';
import { SITE_ORIGIN } from '@/lib/siteSeo';

export { PLAY_STORE_URL };

/**
 * Checkout stays on /pay, which the mobile app does not claim.
 * /business/payment and /business/dashboard open the installed app, and the app cannot take payment.
 */
export function merchantWebPayUrl(
  businessId: string,
  billing: 'monthly' | 'annual' = 'monthly',
): string {
  const id = encodeURIComponent(String(businessId || '').trim());
  return `${SITE_ORIGIN}/pay/${id}?checkout=1&billing=${billing}`;
}

/** Suffix for the WhatsApp "Pay for a plan" button. The template URL already starts with https://finderb.com/pay/ */
export function merchantPayButtonSuffix(
  businessId: string,
  billing: 'monthly' | 'annual' = 'monthly',
): string {
  const id = encodeURIComponent(String(businessId || '').trim());
  return `${id}?checkout=1&billing=${billing}`;
}
