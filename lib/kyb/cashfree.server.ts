import 'server-only';

import { constants, publicEncrypt } from 'crypto';

type CashfreeErrorBody = {
  type?: string;
  code?: string;
  message?: string;
};

export class CashfreeKybError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = 'CashfreeKybError';
  }
}

function credentials() {
  const clientId = process.env.CASHFREE_SECURE_ID_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.CASHFREE_SECURE_ID_CLIENT_SECRET?.trim() || '';
  const env = (process.env.CASHFREE_SECURE_ID_ENV || 'sandbox').trim().toLowerCase();
  return { clientId, clientSecret, env };
}

export function cashfreeKybConfigured(): boolean {
  const { clientId, clientSecret } = credentials();
  return Boolean(clientId && clientSecret);
}

function baseUrl(): string {
  return credentials().env === 'production'
    ? 'https://api.cashfree.com/verification'
    : 'https://sandbox.cashfree.com/verification';
}

/** Vercel has no fixed IP, so Cashfree Public Key 2FA signs each request. */
function publicKeyPem(): string {
  const raw = process.env.CASHFREE_SECURE_ID_PUBLIC_KEY?.trim() || '';
  if (!raw) return '';
  return raw.replace(/\\n/g, '\n');
}

function requestSignature(clientId: string): string | null {
  const pem = publicKeyPem();
  if (!pem) return null;
  const payload = `${clientId}.${Math.floor(Date.now() / 1000)}`;
  return publicEncrypt(
    {
      key: pem,
      padding: constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha1',
    },
    Buffer.from(payload),
  ).toString('base64');
}

function publicCashfreeError(status: number, body: CashfreeErrorBody): CashfreeKybError {
  const code = body.code || '';
  if (code === 'insufficient_balance') {
    return new CashfreeKybError(
      'Business verification is temporarily unavailable. Please try again later.',
      code,
    );
  }
  if (code === 'ip_validation_failed') {
    console.error('[kyb] Cashfree IP validation failed — check fixed outbound proxy / whitelist');
    return new CashfreeKybError(
      'Business verification is temporarily unavailable. Please try again later.',
      code,
    );
  }
  if (status === 401 || code === 'authentication_failed' || code === 'x-client-secret_value_invalid') {
    console.error('[kyb] Cashfree authentication failed');
    return new CashfreeKybError(
      'Business verification is temporarily unavailable. Please try again later.',
      code || 'authentication_failed',
    );
  }
  if (status === 429) {
    return new CashfreeKybError('Too many verification attempts. Please wait and try again.', code || 'rate_limit');
  }
  if (code === 'pan_length_short' || code === 'pan_missing') {
    return new CashfreeKybError('Enter a valid 10-character PAN.', code);
  }
  if (body.message?.trim()) {
    console.error('[kyb] Cashfree error:', status, code, body.message);
  }
  return new CashfreeKybError(
    'Verification could not be completed. Check the details and try again.',
    code || `http_${status}`,
  );
}

function proxyConfig() {
  const url = process.env.CASHFREE_KYB_PROXY_URL?.trim().replace(/\/$/, '') || '';
  const secret = process.env.CASHFREE_KYB_PROXY_SECRET?.trim() || '';
  return { url, secret };
}

type CashfreeHttpMethod = 'GET' | 'POST';

async function cashfreeFetch(
  path: string,
  options: { method?: CashfreeHttpMethod; body?: Record<string, unknown>; query?: Record<string, string | number | undefined> },
): Promise<Response> {
  const method = options.method || 'POST';
  const proxy = proxyConfig();
  if (proxy.url && proxy.secret) {
    return fetch(`${proxy.url}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-finderb-proxy-secret': proxy.secret,
      },
      body: JSON.stringify({
        method,
        path,
        body: options.body || null,
        query: options.query || null,
      }),
      signal: AbortSignal.timeout(45_000),
      cache: 'no-store',
    });
  }

  const { clientId, clientSecret } = credentials();
  if (!clientId || !clientSecret) {
    console.error('[kyb] Cashfree Secure ID keys missing');
    throw new CashfreeKybError(
      'Business verification is temporarily unavailable. Please try again later.',
      'not_configured',
    );
  }

  const signature = requestSignature(clientId);
  const url = new URL(`${baseUrl()}${path}`);
  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }

  return fetch(url.toString(), {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': clientId,
      'x-client-secret': clientSecret,
      'x-api-version': '2023-12-18',
      ...(signature ? { 'x-cf-signature': signature } : {}),
    },
    body: method === 'POST' ? JSON.stringify(options.body || {}) : undefined,
    signal: AbortSignal.timeout(40_000),
    cache: 'no-store',
  });
}

async function cashfreeRequest<T>(
  path: string,
  options: { method?: CashfreeHttpMethod; body?: Record<string, unknown>; query?: Record<string, string | number | undefined> },
): Promise<T> {
  const proxy = proxyConfig();
  if (!proxy.url || !proxy.secret) {
    const { clientId, clientSecret } = credentials();
    if (!clientId || !clientSecret) {
      console.error('[kyb] Cashfree Secure ID keys missing');
      throw new CashfreeKybError(
        'Business verification is temporarily unavailable. Please try again later.',
        'not_configured',
      );
    }
  }

  let response: Response;
  try {
    response = await cashfreeFetch(path, options);
  } catch {
    throw new CashfreeKybError('Verification service is unreachable. Try again in a minute.', 'unreachable');
  }

  const payload = (await response.json().catch(() => ({}))) as T & CashfreeErrorBody & {
    message?: string;
  };
  // DigiLocker document fetch can return 202 while Cashfree finishes pulling the file.
  if (response.status === 202) {
    throw new CashfreeKybError(
      payload.message?.trim() || 'DigiLocker is still preparing the document. Wait a few seconds and try again.',
      'digilocker_pending',
    );
  }
  if (!response.ok) throw publicCashfreeError(response.status, payload);
  return payload;
}

export async function cashfreeVerify<T>(path: string, body: Record<string, unknown>): Promise<T> {
  return cashfreeRequest<T>(path, { method: 'POST', body });
}

export async function cashfreeGet<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
): Promise<T> {
  return cashfreeRequest<T>(path, { method: 'GET', query });
}

export type CashfreePanResult = {
  valid?: boolean;
  type?: string;
  reference_id?: number;
  registered_name?: string;
  name_match_score?: string | number;
  name_match_result?: string;
  pan_status?: string;
  message?: string;
};

export type CashfreeUdyamResult = {
  reference_id?: number;
  status?: string;
  udyam_number?: string | null;
  enterprise_name?: string | null;
};

export type CashfreeGstinResult = {
  reference_id?: number;
  GSTIN?: string;
  legal_name_of_business?: string;
  trade_name_of_business?: string;
  gst_in_status?: string;
  principal_place_address?: string;
  principal_place_split_address?: {
    city?: string;
    district?: string;
    state?: string;
    location?: string;
    pincode?: string;
  };
};

export type CashfreeCinDirector = {
  din?: string;
  name?: string;
  dob?: string;
  designation?: string;
  address?: string;
};

export type CashfreeCinResult = {
  verification_id?: string;
  reference_id?: number;
  status?: string;
  cin?: string;
  company_name?: string;
  cin_status?: string;
  director_details?: CashfreeCinDirector[];
};

export type CashfreeDigilockerCreateResult = {
  verification_id?: string;
  reference_id?: number;
  url?: string;
  status?: string;
};

export type CashfreeDigilockerStatusResult = {
  verification_id?: string;
  reference_id?: number;
  status?: string;
  document_requested?: string[];
  document_consent?: string[];
  user_details?: {
    name?: string;
    dob?: string;
    gender?: string;
    eaadhaar?: string;
    mobile?: string;
  };
};

export type CashfreeDigilockerDocumentResult = {
  verification_id?: string;
  reference_id?: number;
  status?: string;
  message?: string;
  name?: string;
  full_name?: string;
  registered_name?: string;
  uid?: string;
  dob?: string;
  date_of_birth?: string;
  gender?: string;
  pan?: string;
  /** Never persist this — DigiLocker may return a photo blob. */
  photo_link?: string;
};

export async function cashfreeCreateDigilockerUrl(input: {
  verificationId: string;
  redirectUrl: string;
  userFlow?: 'signin' | 'signup';
}): Promise<CashfreeDigilockerCreateResult> {
  return cashfreeVerify('/digilocker', {
    verification_id: input.verificationId,
    document_requested: ['AADHAAR', 'PAN'],
    redirect_url: input.redirectUrl,
    // signup is Cashfree's default and covers first-time DigiLocker users.
    user_flow: input.userFlow || 'signup',
    purpose: 'Business KYC',
    company_name: 'FinderB',
  });
}

export async function cashfreeDigilockerStatus(
  verificationId: string,
  referenceId?: string | number | null,
): Promise<CashfreeDigilockerStatusResult> {
  return cashfreeGet('/digilocker', {
    verification_id: verificationId,
    ...(referenceId != null && referenceId !== '' ? { reference_id: referenceId } : {}),
  });
}

export async function cashfreeDigilockerDocument(
  documentType: 'AADHAAR' | 'PAN',
  verificationId: string,
  referenceId?: string | number | null,
): Promise<CashfreeDigilockerDocumentResult> {
  return cashfreeGet(`/digilocker/document/${documentType}`, {
    verification_id: verificationId,
    ...(referenceId != null && referenceId !== '' ? { reference_id: referenceId } : {}),
  });
}

export async function cashfreeVerifyCin(verificationId: string, cin: string): Promise<CashfreeCinResult> {
  return cashfreeVerify('/cin', { verification_id: verificationId, cin });
}
