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

export function appAndWebPayLine(businessId: string): string {
  return `Get the FinderB app: ${PLAY_STORE_URL} Pay for a plan in your browser: ${merchantWebPayUrl(businessId)}`;
}
