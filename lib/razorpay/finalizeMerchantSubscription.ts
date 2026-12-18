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
import type { RazorpaySubscriptionEntity } from '@/lib/razorpay/subscriptions';
import {
  getRazorpaySubscription,
  subscriptionPeriodFromEntity,
  verifyRazorpaySubscriptionSignature,
} from '@/lib/razorpay/subscriptions';
import { getRazorpayPayment, ensureRazorpayPaymentCaptured, verifyRazorpayPaymentSignature } from '@/lib/razorpay/server';
import { computeRenewalDates } from '@/lib/subscription/merchantSubscription';
import {
  syncSubscriptionInvoiceTrails,
  upsertMerchantPaymentTrail,
} from '@/lib/razorpay/merchantPaymentTrail';
import { applyBusinessPaymentOnce } from '@/lib/razorpay/applyBusinessPaymentOnce';

export type FinalizeSubscriptionAuthInput = {
  businessId: string;
  subscriptionId: string;
  paymentId: string;
  plan: string;
  billingCycle: string;
  razorpaySignature?: string;
  source: 'checkout' | 'webhook';
};

export type FinalizeSubscriptionRenewalInput = {
  businessId: string;
  subscriptionId: string;
  paymentId: string;
  plan: string;
  billingCycle: string;
  amountPaise: number;
  source: 'webhook';
};

export type FinalizeResult =
  | { success: true; alreadyCompleted?: boolean }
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

async function assertPaymentNotReused(
  supabase: NonNullable<ReturnType<typeof createServiceClient>>,
  paymentId: string,
  businessId: string
): Promise<FinalizeResult | null> {
  const { data: existingPayment } = await supabase
    .from('merchant_payments')
    .select('id, status, business_id')
    .eq('payment_id', paymentId)
    .maybeSingle();

  if (existingPayment?.status === 'refunded') {
    return { success: false, error: 'This payment was refunded' };
  }

  if (existingPayment?.status === 'completed' && existingPayment.business_id === businessId) {
    return { success: true, alreadyCompleted: true };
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

  return null;
}

async function completePendingAuthPaymentRecord(
  supabase: NonNullable<ReturnType<typeof createServiceClient>>,
  input: {
    businessId: string;
    subscriptionId: string;
    paymentId: string;
    paymentPayload: Record<string, unknown>;
  },
) {
  await supabase
    .from('merchant_payments')
    .update({
      ...input.paymentPayload,
      status: 'completed',
      payment_id: input.paymentId,
    })
    .eq('business_id', input.businessId)
    .eq('razorpay_subscription_id', input.subscriptionId)
    .eq('payment_type', 'subscription_auth')
    .eq('status', 'pending');
}

/** Entitlement requires a real mandate — never activate on `created` alone. */
const ENTITLEMENT_SUBSCRIPTION_STATUSES = new Set(['authenticated', 'active']);

async function getRazorpaySubscriptionForCheckout(
  subscriptionId: string,
): Promise<RazorpaySubscriptionEntity | null> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const subscription = await getRazorpaySubscription(subscriptionId);
    if (subscription && ENTITLEMENT_SUBSCRIPTION_STATUSES.has(subscription.status)) {
      return subscription;
    }
    if (attempt < 7) {
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
  }

  return getRazorpaySubscription(subscriptionId);
}

async function getCapturedAuthorizationPayment(
  paymentId: string,
): Promise<{ ok: true; payment: NonNullable<Awaited<ReturnType<typeof getRazorpayPayment>>> } | { ok: false; error: string }> {
  const remotePayment = await getRazorpayPayment(paymentId);
  if (!remotePayment) {
    return { ok: false, error: 'Unable to verify authorization payment' };
  }

  const captured =
    remotePayment.status === 'captured'
      ? remotePayment
      : await ensureRazorpayPaymentCaptured(remotePayment);

  if (!captured || captured.status !== 'captured') {
    return {
      ok: false,
      error:
        'Authorization payment is not captured yet. If money was deducted, wait a minute and refresh your dashboard, or contact support.',
    };
  }

  return { ok: true, payment: captured };
}

export async function finalizeSubscriptionAuthorization(
  input: FinalizeSubscriptionAuthInput
): Promise<FinalizeResult> {
  const { businessId, subscriptionId, paymentId, plan, billingCycle, razorpaySignature, source } =
    input;

  if (!businessId || !subscriptionId || !paymentId) {
    return { success: false, error: 'Incomplete subscription details' };
  }

  if (!isValidMerchantPlan(plan) || !isValidBillingCycle(billingCycle) || billingCycle !== 'monthly') {
    return { success: false, error: 'Invalid monthly subscription details' };
  }

  if (source === 'checkout') {
    if (!razorpaySignature) {
      return { success: false, error: 'Missing payment signature' };
    }
    const signatureValid = verifyRazorpaySubscriptionSignature({
      paymentId,
      subscriptionId,
      signature: razorpaySignature,
    });
    if (!signatureValid) {
      return { success: false, error: 'Mandate verification failed' };
    }
  }

  const remoteSubscription =
    source === 'checkout'
      ? await getRazorpaySubscriptionForCheckout(subscriptionId)
      : await getRazorpaySubscription(subscriptionId);
  if (!remoteSubscription) {
    return { success: false, error: 'Unable to verify auto-debit setup. Please contact support if amount was deducted.' };
  }

  if (!ENTITLEMENT_SUBSCRIPTION_STATUSES.has(remoteSubscription.status)) {
    return {
      success: false,
      error:
        remoteSubscription.status === 'created' || remoteSubscription.status === 'pending'
          ? 'Mandate is still confirming. Wait a moment and refresh your dashboard if money was deducted.'
          : `Subscription is not active (status: ${remoteSubscription.status})`,
    };
  }

  const notesBusinessId = remoteSubscription.notes?.businessId?.trim();
  if (notesBusinessId && notesBusinessId !== businessId) {
    return { success: false, error: 'Subscription business mismatch' };
  }

  const paymentResult = await getCapturedAuthorizationPayment(paymentId);
  if (!paymentResult.ok) {
    return { success: false, error: paymentResult.error };
  }
  const remotePayment = paymentResult.payment;
  const orderIdFromPayment = remotePayment.order_id?.trim() || null;

  const notesPlan = remoteSubscription.notes?.plan?.trim();
  const notesCycle = remoteSubscription.notes?.billingCycle?.trim();
  if (
    (notesPlan && notesPlan !== plan) ||
    (notesCycle && notesCycle !== billingCycle)
  ) {
    return {
      success: false,
      error: 'Subscription plan does not match the completed Razorpay mandate',
    };
  }

  const authoritativePlan =
    notesPlan && isValidMerchantPlan(notesPlan) ? notesPlan : plan;
  const authoritativeCycle =
    notesCycle && isValidBillingCycle(notesCycle) ? notesCycle : billingCycle;
  if (authoritativeCycle !== 'monthly') {
    return { success: false, error: 'Invalid monthly subscription details' };
  }

  const expectedAmount = await getPlanAmountInPaise(
    authoritativePlan as MerchantPlan,
    authoritativeCycle as BillingCycle,
  );
  if (remotePayment.amount !== expectedAmount) {
    return { success: false, error: 'Authorization amount mismatch' };
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return { success: false, error: 'Payment service is not configured' };
  }

  const reuse = await assertPaymentNotReused(supabase, paymentId, businessId);
  if (reuse && !reuse.success) return reuse;
  const trailAlreadyDone = Boolean(reuse?.alreadyCompleted);

  const { data: business, error: businessError } = await supabase
    .from('Business')
    .select('id, razorpaySubscriptionId, paymentId, paymentStatus, planStartedAt, planExpiresAt')
    .eq('id', businessId)
    .single();

  if (businessError || !business) {
    return { success: false, error: 'Business not found' };
  }

  if (
    business.razorpaySubscriptionId &&
    business.razorpaySubscriptionId !== subscriptionId
  ) {
    return { success: false, error: 'Subscription does not match merchant account' };
  }

  const alreadyOnBusiness = business.paymentId === paymentId;
  if (
    alreadyOnBusiness &&
    business.paymentStatus === 'completed' &&
    trailAlreadyDone
  ) {
    return { success: true, alreadyCompleted: true };
  }

  const currentExpiresAt = business.planExpiresAt ? new Date(String(business.planExpiresAt)) : null;
  const stillPaid = Boolean(currentExpiresAt && currentExpiresAt > new Date());
  // Repair path must not re-stack the paid window for the same paymentId.
  const purchasedWindow = alreadyOnBusiness
    ? {
        planStartedAt: business.planStartedAt
          ? new Date(String(business.planStartedAt))
          : new Date(),
        planExpiresAt:
          currentExpiresAt && currentExpiresAt > new Date()
            ? currentExpiresAt
            : subscriptionPeriodFromEntity(
                remoteSubscription,
                authoritativeCycle as BillingCycle,
              ).planExpiresAt,
      }
    : stillPaid
      ? computeRenewalDates({
          currentExpiresAt,
          billingCycle: authoritativeCycle as BillingCycle,
        })
      : subscriptionPeriodFromEntity(remoteSubscription, authoritativeCycle as BillingCycle);
  const planStartedAt = purchasedWindow.planStartedAt;
  const planExpiresAt = purchasedWindow.planExpiresAt;
  const nowIso = new Date().toISOString();

  // Trail first — unique payment_id is the commit point before entitlement.
  const trail = await upsertMerchantPaymentTrail({
    businessId,
    plan: authoritativePlan,
    billingCycle: authoritativeCycle,
    amountPaise: expectedAmount,
    status: 'completed',
    paymentType: 'subscription_auth',
    orderId: orderIdFromPayment,
    paymentId,
    subscriptionId,
    source,
    planStartedAt: planStartedAt.toISOString(),
    planExpiresAt: planExpiresAt.toISOString(),
  });
  if (!trail.ok) {
    console.error('[razorpay] subscription auth trail write failed:', trail.error);
    await completePendingAuthPaymentRecord(supabase, {
      businessId,
      subscriptionId,
      paymentId,
      paymentPayload: {
        business_id: businessId,
        plan: authoritativePlan,
        billing_cycle: authoritativeCycle,
        amount_paise: expectedAmount,
        currency: 'INR',
        status: 'completed',
        payment_id: paymentId,
        order_id: orderIdFromPayment,
        razorpay_subscription_id: subscriptionId,
        payment_type: 'subscription_auth',
        source,
        plan_started_at: planStartedAt.toISOString(),
        plan_expires_at: planExpiresAt.toISOString(),
        updated_at: nowIso,
      },
    });
  }

  // Repair path: trail may already be completed while Business was never activated.
  const applied = await applyBusinessPaymentOnce({
    supabase,
    businessId,
    paymentId,
    patch: {
      paymentStatus: 'completed',
      paymentId,
      orderId: orderIdFromPayment,
      selectedPlan: authoritativePlan,
      billingCycle: authoritativeCycle,
      planStartedAt: planStartedAt.toISOString(),
      planExpiresAt: planExpiresAt.toISOString(),
      razorpaySubscriptionId: subscriptionId,
      subscriptionStatus: remoteSubscription.status,
      autoRenewEnabled: true,
      mandateStatus: 'active',
      subscriptionCancelledAt: null,
      updatedAt: nowIso,
    },
  });

  if (!applied.ok) {
    return { success: false, error: applied.error };
  }

  await syncSubscriptionInvoiceTrails({
    businessId,
    subscriptionId,
    plan: authoritativePlan,
    billingCycle: authoritativeCycle,
  });

  await revalidateMerchantPaths(businessId);
  return { success: true, alreadyCompleted: applied.alreadyApplied || trailAlreadyDone };
}

export async function finalizeSubscriptionRenewal(
  input: FinalizeSubscriptionRenewalInput
): Promise<FinalizeResult> {
  const { businessId, subscriptionId, paymentId, plan, billingCycle, amountPaise, source } = input;

  if (!isValidMerchantPlan(plan) || !isValidBillingCycle(billingCycle)) {
    return { success: false, error: 'Invalid plan or billing cycle' };
  }

  const remotePayment = await getRazorpayPayment(paymentId);
  if (!remotePayment || remotePayment.status !== 'captured') {
    return { success: false, error: 'Renewal payment is not captured' };
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return { success: false, error: 'Payment service is not configured' };
  }

  const reuse = await assertPaymentNotReused(supabase, paymentId, businessId);
  if (reuse && !reuse.success) return reuse;
  const trailAlreadyDone = Boolean(reuse?.alreadyCompleted);

  const { data: business, error: businessError } = await supabase
    .from('Business')
    .select(
      'id, planStartedAt, planExpiresAt, razorpaySubscriptionId, autoRenewEnabled, selectedPlan, billingCycle, paymentId, paymentStatus',
    )
    .eq('id', businessId)
    .single();

  if (businessError || !business) {
    return { success: false, error: 'Business not found' };
  }

  if (business.razorpaySubscriptionId && business.razorpaySubscriptionId !== subscriptionId) {
    return { success: false, error: 'Subscription mismatch for renewal' };
  }

  const alreadyOnBusiness = business.paymentId === paymentId;
  if (
    alreadyOnBusiness &&
    business.paymentStatus === 'completed' &&
    trailAlreadyDone
  ) {
    return { success: true, alreadyCompleted: true };
  }

  const remoteSubscription = await getRazorpaySubscription(subscriptionId);
  const notesPlan = remoteSubscription?.notes?.plan?.trim();
  const notesCycle = remoteSubscription?.notes?.billingCycle?.trim();
  if (
    (notesPlan && notesPlan !== plan) ||
    (notesCycle && notesCycle !== billingCycle)
  ) {
    return { success: false, error: 'Renewal plan does not match subscription notes' };
  }

  const authoritativePlan =
    (notesPlan && isValidMerchantPlan(notesPlan) ? notesPlan : null) ||
    (isValidMerchantPlan(String(business.selectedPlan || ''))
      ? String(business.selectedPlan)
      : plan);
  const authoritativeCycle =
    (notesCycle && isValidBillingCycle(notesCycle) ? notesCycle : null) ||
    (isValidBillingCycle(String(business.billingCycle || ''))
      ? String(business.billingCycle)
      : billingCycle);

  const expectedAmount = await getPlanAmountInPaise(
    authoritativePlan as MerchantPlan,
    authoritativeCycle as BillingCycle,
  );
  if (remotePayment.amount !== expectedAmount || amountPaise !== expectedAmount) {
    return { success: false, error: 'Renewal amount mismatch' };
  }

  const period = remoteSubscription
    ? subscriptionPeriodFromEntity(remoteSubscription, authoritativeCycle as BillingCycle)
    : null;

  const currentExpiresAt = business.planExpiresAt ? new Date(business.planExpiresAt) : null;
  const stillPaid = Boolean(currentExpiresAt && currentExpiresAt > new Date());
  const stacked =
    !alreadyOnBusiness && stillPaid
      ? computeRenewalDates({
          currentExpiresAt,
          billingCycle: authoritativeCycle as BillingCycle,
        })
      : null;
  const planStartedAt = alreadyOnBusiness
    ? business.planStartedAt
      ? new Date(String(business.planStartedAt))
      : new Date()
    : stacked?.planStartedAt ?? period?.planStartedAt ?? new Date();
  const planExpiresAt = alreadyOnBusiness
    ? currentExpiresAt && currentExpiresAt > new Date()
      ? currentExpiresAt
      : computeRenewalDates({
          currentExpiresAt: null,
          billingCycle: authoritativeCycle as BillingCycle,
        }).planExpiresAt
    : stacked?.planExpiresAt ??
      period?.planExpiresAt ??
      computeRenewalDates({
        currentExpiresAt: null,
        billingCycle: authoritativeCycle as BillingCycle,
      }).planExpiresAt;

  const nowIso = new Date().toISOString();

  const trail = await upsertMerchantPaymentTrail({
    businessId,
    plan: authoritativePlan,
    billingCycle: authoritativeCycle,
    amountPaise: expectedAmount,
    status: 'completed',
    paymentType: 'subscription_renewal',
    orderId: remotePayment.order_id?.trim() || null,
    paymentId,
    subscriptionId,
    source,
    planStartedAt: planStartedAt.toISOString(),
    planExpiresAt: planExpiresAt.toISOString(),
  });
  if (!trail.ok) {
    console.error('[razorpay] subscription renewal trail write failed:', trail.error);
    return { success: false, error: trail.error || 'Failed to record renewal' };
  }

  const applied = await applyBusinessPaymentOnce({
    supabase,
    businessId,
    paymentId,
    patch: {
      paymentStatus: 'completed',
      paymentId,
      selectedPlan: authoritativePlan,
      billingCycle: authoritativeCycle,
      planStartedAt: planStartedAt.toISOString(),
      planExpiresAt: planExpiresAt.toISOString(),
      razorpaySubscriptionId: subscriptionId,
      subscriptionStatus: remoteSubscription?.status ?? 'active',
      autoRenewEnabled: business.autoRenewEnabled !== false,
      mandateStatus: 'active',
      updatedAt: nowIso,
    },
  });

  if (!applied.ok) {
    return { success: false, error: applied.error };
  }

  await syncSubscriptionInvoiceTrails({
    businessId,
    subscriptionId,
    plan: authoritativePlan,
    billingCycle: authoritativeCycle,
  });

  await revalidateMerchantPaths(businessId);
  return { success: true, alreadyCompleted: applied.alreadyApplied || trailAlreadyDone };
}

export async function applySubscriptionCancellation(params: {
  businessId: string;
  subscriptionId: string;
  status: string;
  cancelAtCycleEnd: boolean;
}): Promise<FinalizeResult> {
  const supabase = createServiceClient();
  if (!supabase) {
    return { success: false, error: 'Payment service is not configured' };
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from('Business')
    .update({
      subscriptionStatus: params.status,
      autoRenewEnabled: false,
      mandateStatus: 'cancelled',
      subscriptionCancelledAt: nowIso,
      updatedAt: nowIso,
    })
    .eq('id', params.businessId)
    .eq('razorpaySubscriptionId', params.subscriptionId);

  if (error) {
    console.error('[razorpay] subscription cancellation sync failed:', error);
    return { success: false, error: 'Failed to update cancellation status' };
  }

  await revalidateMerchantPaths(params.businessId);
  return { success: true };
}

export async function applySubscriptionHalted(params: {
  businessId: string;
  subscriptionId: string;
  status: string;
}): Promise<FinalizeResult> {
  const supabase = createServiceClient();
  if (!supabase) {
    return { success: false, error: 'Payment service is not configured' };
  }

  const { error } = await supabase
    .from('Business')
    .update({
      subscriptionStatus: params.status,
      mandateStatus: 'failed',
      autoRenewEnabled: false,
      updatedAt: new Date().toISOString(),
    })
    .eq('id', params.businessId)
    .eq('razorpaySubscriptionId', params.subscriptionId);

  if (error) {
    return { success: false, error: 'Failed to update halted subscription' };
  }

  await revalidateMerchantPaths(params.businessId);
  return { success: true };
}

/** Re-export order signature verify for annual one-time flow. */
export { verifyRazorpayPaymentSignature };
