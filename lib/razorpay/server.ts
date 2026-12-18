import crypto from 'crypto';
import { type BillingCycle, type MerchantPlan } from '@/lib/razorpay/plans';
import { getPlanAmountInPaise } from '@/lib/razorpay/planAmount';

export type RazorpayOrderResponse = {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
};

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  return { keyId, keySecret };
}

export function isRazorpayConfigured(): boolean {
  const { keyId, keySecret } = getRazorpayCredentials();
  return Boolean(keyId && keySecret);
}

export function getPublicRazorpayKeyId(): string | undefined {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
}

export async function createRazorpayAmountOrder(params: {
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<{ success: true; order: RazorpayOrderResponse; keyId: string } | { success: false; error: string }> {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    return { success: false, error: 'Online payment is not available right now. Please try again later or contact support.' };
  }
  if (!Number.isInteger(params.amountPaise) || params.amountPaise < 100) {
    return { success: false, error: 'This package amount cannot be charged.' };
  }
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt.slice(0, 40),
      notes: params.notes,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    console.error('Razorpay order creation failed:', data);
    return { success: false, error: data?.error?.description || 'Failed to create payment order. Please try again.' };
  }
  return {
    success: true,
    order: { id: data.id, amount: data.amount, currency: data.currency, receipt: data.receipt },
    keyId,
  };
}

export async function createRazorpayOrder(params: {
  businessId: string;
  plan: MerchantPlan;
  billingCycle: BillingCycle;
}): Promise<{ success: true; order: RazorpayOrderResponse; keyId: string } | { success: false; error: string }> {
  const { keyId, keySecret } = getRazorpayCredentials();

  if (!keyId || !keySecret) {
    return {
      success: false,
      error: 'Online payment is not available right now. Please try again later or contact support.',
    };
  }

  const amount = await getPlanAmountInPaise(params.plan, params.billingCycle);
  const receipt = `biz_${params.businessId.slice(0, 8)}_${Date.now()}`;

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      amount,
      currency: 'INR',
      receipt,
      notes: {
        businessId: params.businessId,
        plan: params.plan,
        billingCycle: params.billingCycle,
      },
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error('Razorpay order creation failed:', data);
    return {
      success: false,
      error: data?.error?.description || 'Failed to create payment order. Please try again.',
    };
  }

  return {
    success: true,
    order: {
      id: data.id,
      amount: data.amount,
      currency: data.currency,
      receipt: data.receipt,
    },
    keyId,
  };
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const { keySecret } = getRazorpayCredentials();
  if (!keySecret) return false;

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');

  try {
    const expectedBuf = Buffer.from(expected, 'hex');
    const signatureBuf = Buffer.from(params.signature, 'hex');
    if (expectedBuf.length !== signatureBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, signatureBuf);
  } catch {
    return false;
  }
}

export function getRazorpayWebhookSecret(): string | undefined {
  return process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || undefined;
}

export function isRazorpayWebhookConfigured(): boolean {
  return Boolean(getRazorpayWebhookSecret() && isRazorpayConfigured());
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = getRazorpayWebhookSecret();
  if (!secret || !signature) return false;

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  try {
    const expectedBuf = Buffer.from(expected, 'hex');
    const signatureBuf = Buffer.from(signature, 'hex');
    if (expectedBuf.length !== signatureBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, signatureBuf);
  } catch {
    return false;
  }
}

export function getRazorpayBasicAuth(): string | null {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) return null;
  return Buffer.from(`${keyId}:${keySecret}`).toString('base64');
}

export type RazorpayPaymentEntity = {
  id: string;
  order_id: string;
  status: string;
  amount: number;
  currency: string;
  captured: boolean;
  notes?: Record<string, string>;
  created_at?: number;
};

export async function listRazorpayPaymentsPage(
  skip = 0,
  count = 100,
): Promise<RazorpayPaymentEntity[]> {
  const auth = getRazorpayBasicAuth();
  if (!auth) return [];

  const response = await fetch(
    `https://api.razorpay.com/v1/payments?count=${count}&skip=${skip}`,
    {
      headers: { Authorization: `Basic ${auth}` },
      cache: 'no-store',
    },
  );

  if (!response.ok) {
    console.error('[razorpay] list payments failed:', response.status);
    return [];
  }

  const data = (await response.json()) as { items?: RazorpayPaymentEntity[] };
  return data.items ?? [];
}

export type RazorpayOrderEntity = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  notes?: Record<string, string>;
};

export async function getRazorpayPayment(
  paymentId: string
): Promise<RazorpayPaymentEntity | null> {
  const auth = getRazorpayBasicAuth();
  if (!auth) return null;

  const response = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: 'no-store',
  });

  if (!response.ok) {
    console.error('[razorpay] fetch payment failed:', paymentId, response.status);
    return null;
  }

  return (await response.json()) as RazorpayPaymentEntity;
}

export async function getRazorpayOrder(orderId: string): Promise<RazorpayOrderEntity | null> {
  const auth = getRazorpayBasicAuth();
  if (!auth) return null;

  const response = await fetch(`https://api.razorpay.com/v1/orders/${orderId}`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: 'no-store',
  });

  if (!response.ok) {
    console.error('[razorpay] fetch order failed:', orderId, response.status);
    return null;
  }

  return (await response.json()) as RazorpayOrderEntity;
}

export async function captureRazorpayPayment(
  paymentId: string,
  amount: number
): Promise<{ success: true; payment: RazorpayPaymentEntity } | { success: false }> {
  const auth = getRazorpayBasicAuth();
  if (!auth) return { success: false };

  const response = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}/capture`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({ amount, currency: 'INR' }),
    cache: 'no-store',
  });

  const data = await response.json();

  if (!response.ok) {
    console.error('[razorpay] capture payment failed:', paymentId, data);
    return { success: false };
  }

  return { success: true, payment: data as RazorpayPaymentEntity };
}

export async function ensureRazorpayPaymentCaptured(
  payment: RazorpayPaymentEntity
): Promise<RazorpayPaymentEntity | null> {
  if (payment.status === 'captured' && payment.captured) {
    return payment;
  }

  const latest = await getRazorpayPayment(payment.id);
  if (latest?.status === 'captured') {
    return latest;
  }

  if (latest?.status === 'authorized' || payment.status === 'authorized') {
    const captureResult = await captureRazorpayPayment(payment.id, payment.amount);
    if (captureResult.success && captureResult.payment.status === 'captured') {
      return captureResult.payment;
    }
  }

  return null;
}
