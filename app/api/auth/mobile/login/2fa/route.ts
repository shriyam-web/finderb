import { mobileApiJson, mobileApiOptions } from '@/lib/mobileApiCors';
import { completeBusinessTwoFactor } from '@/lib/auth/businessLoginSecurity.server';
import { mobileAuthSuccessForUserId } from '@/lib/auth/mobileAuth.server';
import { enforceRateLimit } from '@/lib/security/enforceRateLimit.server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export function OPTIONS() {
  return mobileApiOptions();
}

export async function POST(request: Request) {
  const ipLimit = await enforceRateLimit('auth');
  if (!ipLimit.ok) {
    return mobileApiJson({ success: false, error: ipLimit.error }, 429);
  }

  try {
    const body = (await request.json()) as { ticket?: string; code?: string };
    const ticket = String(body.ticket || '').trim();
    const code = String(body.code || '').trim();
    const done = await completeBusinessTwoFactor(ticket, code);
    if (!done.success) return mobileApiJson(done, 401);
    if (done.kind !== 'user') {
      return mobileApiJson({ success: false, error: 'Sign in again from the business page.' }, 401);
    }
    const auth = await mobileAuthSuccessForUserId(done.id, false, { skipTwoFactor: true });
    return mobileApiJson(auth, auth.success ? 200 : 401);
  } catch (error) {
    console.error('[mobile login 2fa]', error);
    return mobileApiJson({ success: false, error: 'Could not finish sign-in. Please try again.' }, 500);
  }
}
