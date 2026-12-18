import 'server-only';

import type { createServiceClient } from '@/lib/supabase/service';

type ServiceClient = NonNullable<ReturnType<typeof createServiceClient>>;

/**
 * Apply a Business payment activation only once per Razorpay paymentId.
 * Retries that share the same paymentId become no-ops after the first write.
 * A different paymentId (renewal / stacked charge) still updates normally.
 */
export async function applyBusinessPaymentOnce(input: {
  supabase: ServiceClient;
  businessId: string;
  paymentId: string;
  patch: Record<string, unknown>;
}): Promise<{ ok: true; alreadyApplied: boolean } | { ok: false; error: string }> {
  const { supabase, businessId, paymentId, patch } = input;

  const { data, error } = await supabase
    .from('Business')
    .update(patch)
    .eq('id', businessId)
    .or(`paymentId.is.null,paymentId.neq.${paymentId}`)
    .select('id');

  if (error) {
    console.error('[razorpay] conditional business payment update failed:', error);
    return { ok: false, error: 'Failed to activate subscription' };
  }

  if (data?.length) {
    return { ok: true, alreadyApplied: false };
  }

  const { data: current } = await supabase
    .from('Business')
    .select('paymentId, paymentStatus')
    .eq('id', businessId)
    .maybeSingle();

  if (current?.paymentId === paymentId && current.paymentStatus === 'completed') {
    return { ok: true, alreadyApplied: true };
  }

  // Same paymentId recorded but status not completed — repair access.
  if (current?.paymentId === paymentId) {
    const { error: repairError } = await supabase
      .from('Business')
      .update(patch)
      .eq('id', businessId)
      .eq('paymentId', paymentId);

    if (repairError) {
      console.error('[razorpay] business payment repair failed:', repairError);
      return { ok: false, error: 'Failed to activate subscription' };
    }
    return { ok: true, alreadyApplied: false };
  }

  return { ok: false, error: 'Could not activate subscription (concurrent update)' };
}
