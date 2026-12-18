import 'server-only';

import { revalidatePath } from 'next/cache';
import { revalidateBusinessProfilePaths } from '@/lib/businessRevalidation';
import { createServiceClient } from '@/lib/supabase/service';

export type RevokeMerchantPaymentResult =
  | { success: true; alreadyRevoked?: boolean; businessId?: string }
  | { success: false; error: string };

async function revalidateMerchantPaths(businessId: string) {
  revalidatePath('/business/dashboard');
  revalidatePath(`/business/payment/${businessId}`);
  const supabase = createServiceClient();
  if (!supabase) return;
  const { data } = await supabase
    .from('Business')
    .select('id, slug, businessName, city')
    .eq('id', businessId)
    .maybeSingle();
  if (data) revalidateBusinessProfilePaths(data);
}

/**
 * Revoke paid merchant access after a Razorpay refund or lost dispute.
 * Marks the payment trail refunded and ends the paid window immediately —
 * no paid entitlements after money is returned.
 */
export async function revokeMerchantPaymentAccess(input: {
  paymentId: string;
  reason: 'refund' | 'dispute';
}): Promise<RevokeMerchantPaymentResult> {
  const paymentId = String(input.paymentId || '').trim();
  if (!paymentId) {
    return { success: false, error: 'Missing payment id' };
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return { success: false, error: 'Payment service is not configured' };
  }

  const nowIso = new Date().toISOString();

  const { data: trail } = await supabase
    .from('merchant_payments')
    .select('id, business_id, status, payment_type')
    .eq('payment_id', paymentId)
    .maybeSingle();

  // Also match businesses whose latest paymentId is this one (legacy rows without trail).
  let businessId = trail?.business_id ? String(trail.business_id) : null;
  if (!businessId) {
    const { data: byPayment } = await supabase
      .from('Business')
      .select('id')
      .eq('paymentId', paymentId)
      .maybeSingle();
    businessId = byPayment?.id ? String(byPayment.id) : null;
  }

  if (!businessId) {
    // Not a merchant-plan payment (e.g. promotion) — ignore quietly.
    return { success: true, alreadyRevoked: true };
  }

  if (trail?.status === 'refunded') {
    const { data: business } = await supabase
      .from('Business')
      .select('id, paymentStatus, paymentId, planExpiresAt')
      .eq('id', businessId)
      .maybeSingle();

    const expiresAt = business?.planExpiresAt ? new Date(String(business.planExpiresAt)) : null;
    const stillActive =
      business?.paymentStatus === 'completed' &&
      business?.paymentId === paymentId &&
      expiresAt !== null &&
      expiresAt > new Date();

    if (!stillActive) {
      return { success: true, alreadyRevoked: true, businessId };
    }
  }

  if (trail?.id) {
    const { error: trailError } = await supabase
      .from('merchant_payments')
      .update({
        status: 'refunded',
        source: input.reason,
        updated_at: nowIso,
      })
      .eq('id', trail.id);

    if (trailError) {
      console.error('[razorpay] refund trail update failed:', trailError);
      return { success: false, error: 'Failed to mark payment refunded' };
    }
  } else {
    await supabase.from('merchant_payments').insert({
      business_id: businessId,
      plan: 'unknown',
      billing_cycle: 'monthly',
      amount_paise: 0,
      currency: 'INR',
      status: 'refunded',
      payment_id: paymentId,
      payment_type: 'one_time',
      source: input.reason,
      created_at: nowIso,
      updated_at: nowIso,
    });
  }

  // End paid window immediately. Entitlement requires paymentStatus=completed
  // + future planExpiresAt — refunded status fails that gate.
  const { error: businessError } = await supabase
    .from('Business')
    .update({
      paymentStatus: 'refunded',
      planExpiresAt: nowIso,
      autoRenewEnabled: false,
      mandateStatus: 'cancelled',
      subscriptionStatus: 'cancelled',
      updatedAt: nowIso,
    })
    .eq('id', businessId);

  if (businessError) {
    console.error('[razorpay] refund business update failed:', businessError);
    return { success: false, error: 'Failed to revoke merchant access' };
  }

  await revalidateMerchantPaths(businessId);
  return { success: true, businessId };
}
