import 'server-only';

import { revalidatePath } from 'next/cache';
import { revalidateBusinessProfilePaths } from '@/lib/businessRevalidation';
import { createServiceClient } from '@/lib/supabase/service';
import {
  type BillingCycle,
  type MerchantPlan,
  isValidBillingCycle,
  isValidMerchantPlan,
} from '@/lib/razorpay/plans';
import { getPlanAmountInPaise } from '@/lib/razorpay/planAmount';
import {
  getRazorpayOrder,
  getRazorpayPayment,
  verifyRazorpayPaymentSignature,
} from '@/lib/razorpay/server';
import { computeRenewalDates } from '@/lib/subscription/merchantSubscription';
import { upsertMerchantPaymentTrail } from '@/lib/razorpay/merchantPaymentTrail';
import { applyBusinessPaymentOnce } from '@/lib/razorpay/applyBusinessPaymentOnce';

export type FinalizeMerchantPaymentInput = {
  businessId: string;
  orderId: string;
  paymentId: string;
  plan: string;
  billingCycle: string;
  amountPaise: number;
  razorpaySignature?: string;
  source: 'checkout' | 'webhook';
};

export type FinalizeMerchantPaymentResult =
  | { success: true; alreadyCompleted?: boolean }
  | { success: false; error: string };

async function revalidateMerchantPaymentPaths(businessId: string) {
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

export async function finalizeMerchantPayment(
  input: FinalizeMerchantPaymentInput
): Promise<FinalizeMerchantPaymentResult> {
  const {
    businessId,
    orderId,
    paymentId,
    plan,
    billingCycle,
    amountPaise,
    razorpaySignature,
    source,
  } = input;

  if (!businessId || !orderId || !paymentId) {
    return { success: false, error: 'Incomplete payment details' };
  }

  if (!isValidMerchantPlan(plan) || !isValidBillingCycle(billingCycle)) {
    return { success: false, error: 'Invalid plan or billing cycle' };
  }

  // Always verify against Razorpay (not client-claimed amount/plan). Checkout previously
  // trusted amountPaise from the caller, which allowed underpay → higher-plan activation.
  if (source === 'checkout') {
    if (!razorpaySignature) {
      return { success: false, error: 'Missing payment signature' };
    }
    const signatureValid = verifyRazorpayPaymentSignature({
      orderId,
      paymentId,
      signature: razorpaySignature,
    });
    if (!signatureValid) {
      return { success: false, error: 'Payment verification failed' };
    }
  }

  const remotePayment = await getRazorpayPayment(paymentId);
  if (!remotePayment) {
    return {
      success: false,
      error: 'Unable to verify payment. Please contact support if amount was deducted.',
    };
  }
  if (remotePayment.status !== 'captured') {
    return { success: false, error: `Payment is not captured (status: ${remotePayment.status})` };
  }
  if (remotePayment.order_id !== orderId) {
    return { success: false, error: 'Payment order mismatch' };
  }

  const remoteOrder = await getRazorpayOrder(orderId);
  if (!remoteOrder) {
    return {
      success: false,
      error: 'Unable to verify payment order. Please contact support if amount was deducted.',
    };
  }

  // Order notes + amount are the source of truth (set server-side at create).
  const orderBusinessId = remoteOrder.notes?.businessId?.trim();
  const orderPlan = remoteOrder.notes?.plan?.trim();
  const orderCycle = remoteOrder.notes?.billingCycle?.trim();
  if (!orderBusinessId || !orderPlan || !orderCycle) {
    return { success: false, error: 'Payment order is missing plan metadata' };
  }
  if (orderBusinessId !== businessId) {
    return { success: false, error: 'Payment business mismatch' };
  }
  if (!isValidMerchantPlan(orderPlan) || !isValidBillingCycle(orderCycle)) {
    return { success: false, error: 'Payment order has invalid plan metadata' };
  }
  if (orderPlan !== plan || orderCycle !== billingCycle) {
    return {
      success: false,
      error: 'Payment plan does not match the completed Razorpay order',
    };
  }

  const authoritativePlan = orderPlan;
  const authoritativeCycle = orderCycle;
  const expectedAmount = await getPlanAmountInPaise(
    authoritativePlan as MerchantPlan,
    authoritativeCycle as BillingCycle,
  );
  if (remoteOrder.amount !== expectedAmount) {
    return { success: false, error: 'Order amount mismatch' };
  }
  if (remotePayment.amount !== expectedAmount) {
    return { success: false, error: 'Remote payment amount mismatch' };
  }
  if (amountPaise !== expectedAmount) {
    return { success: false, error: 'Payment amount does not match selected plan' };
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return { success: false, error: 'Payment service is not configured' };
  }

  const { data: existingPayment } = await supabase
    .from('merchant_payments')
    .select('id, status, business_id')
    .eq('payment_id', paymentId)
    .maybeSingle();

  if (existingPayment?.status === 'refunded') {
    return { success: false, error: 'This payment was refunded' };
  }

  const { data: duplicatePayment } = await supabase
    .from('merchant_payments')
    .select('id')
    .eq('payment_id', paymentId)
    .neq('business_id', businessId)
    .maybeSingle();

  if (duplicatePayment) {
    return { success: false, error: 'This payment has already been used' };
  }

  const { data: current, error: currentError } = await supabase
    .from('Business')
    .select('id, paymentStatus, paymentId, orderId, planStartedAt, planExpiresAt')
    .eq('id', businessId)
    .single();

  if (currentError || !current) {
    return { success: false, error: 'Business not found' };
  }

  const alreadyOnBusiness = current.paymentId === paymentId;
  const trailAlreadyDone =
    existingPayment?.status === 'completed' && existingPayment.business_id === businessId;

  if (alreadyOnBusiness && current.paymentStatus === 'completed' && trailAlreadyDone) {
    return { success: true, alreadyCompleted: true };
  }

  const currentExpiresAt = current.planExpiresAt ? new Date(current.planExpiresAt) : null;
  const nowIso = new Date().toISOString();

  // Repair path: payment already linked — do not re-stack the paid window.
  const { planStartedAt, planExpiresAt, subscriptionStartIso } = alreadyOnBusiness
    ? {
        planStartedAt: current.planStartedAt
          ? new Date(String(current.planStartedAt))
          : new Date(),
        planExpiresAt:
          currentExpiresAt && currentExpiresAt > new Date()
            ? currentExpiresAt
            : computeRenewalDates({
                currentExpiresAt: null,
                billingCycle: authoritativeCycle as BillingCycle,
              }).planExpiresAt,
        subscriptionStartIso: current.planStartedAt
          ? String(current.planStartedAt)
          : nowIso,
      }
    : (() => {
        const dates = computeRenewalDates({
          currentExpiresAt,
          billingCycle: authoritativeCycle as BillingCycle,
        });
        return {
          ...dates,
          subscriptionStartIso:
            currentExpiresAt && currentExpiresAt > new Date()
              ? currentExpiresAt.toISOString()
              : nowIso,
        };
      })();

  // Trail first — unique payment_id is the commit point before entitlement.
  const trail = await upsertMerchantPaymentTrail({
    businessId,
    plan: authoritativePlan,
    billingCycle: authoritativeCycle,
    amountPaise: expectedAmount,
    status: 'completed',
    paymentType: 'one_time',
    orderId,
    paymentId,
    source,
    planStartedAt: planStartedAt.toISOString(),
    planExpiresAt: planExpiresAt.toISOString(),
  });
  if (!trail.ok) {
    console.error('[razorpay] payment trail write failed:', trail.error);
    return { success: false, error: trail.error || 'Failed to record payment' };
  }

  const applied = await applyBusinessPaymentOnce({
    supabase,
    businessId,
    paymentId,
    patch: {
      paymentStatus: 'completed',
      paymentId,
      orderId,
      selectedPlan: authoritativePlan,
      billingCycle: authoritativeCycle,
      planStartedAt: subscriptionStartIso,
      planExpiresAt: planExpiresAt.toISOString(),
      updatedAt: nowIso,
    },
  });

  if (!applied.ok) {
    return { success: false, error: applied.error };
  }

  await revalidateMerchantPaymentPaths(businessId);
  return { success: true, alreadyCompleted: applied.alreadyApplied };
}
