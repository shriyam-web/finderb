/**
 * Map internal / vendor / DB failures to messages safe for merchants and end users.
 * Always log the real cause server-side before returning these.
 */

const SENSITIVE =
  /supabase\/|\.sql\b|schema cache|does not exist|column |relation |postgres|prisma|DATABASE_URL|SERVICE_ROLE|API[_-]?KEY|RESEND_|CASHFREE|Secure ID|IP Whitelist|Vercel|localhost|ECONNREFUSED|stack|bearer\s|eyJ[A-Za-z0-9_-]{8,}|service_role|secret|password|token|SUPABASE_|NEXT_PUBLIC_|EXPO_PUBLIC_|aws |s3:\/\//i;

const FALLBACK = 'Something went wrong. Please try again in a few minutes.';

function readMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return '';
}

/** True when a string looks like an ops/vendor leak. */
export function looksLikeInternalError(text: string): boolean {
  const value = text.trim();
  if (!value) return true;
  if (value.length > 180) return true;
  if (SENSITIVE.test(value)) return true;
  if (/^error\s*:/i.test(value)) return true;
  if (/at\s+\S+\s+\(/.test(value)) return true;
  return false;
}

/**
 * Prefer a known-safe message; otherwise fall back.
 * Never return SQL paths, env var names, or raw vendor dumps.
 */
export function toPublicError(error: unknown, fallback: string = FALLBACK): string {
  const text = readMessage(error).trim();
  if (!text || looksLikeInternalError(text)) {
    if (text) console.error('[publicError]', text);
    return fallback.trim() || FALLBACK;
  }
  return text;
}

/** Sanitize an already-built user-facing string (e.g. result.error from another layer). */
export function sanitizePublicMessage(message: string | null | undefined, fallback: string = FALLBACK): string {
  const text = String(message || '').trim();
  if (!text || looksLikeInternalError(text)) return fallback.trim() || FALLBACK;
  return text;
}
