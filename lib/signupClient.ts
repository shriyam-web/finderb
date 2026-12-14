export type SignupClient = 'website' | 'mobile';

export function normalizeSignupClient(value: unknown): SignupClient | null {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  if (raw === 'website' || raw === 'web' || raw === 'browser') return 'website';
  if (raw === 'mobile' || raw === 'app' || raw === 'android' || raw === 'ios') return 'mobile';
  return null;
}

export function signupClientLabel(value: unknown): string {
  const client = normalizeSignupClient(value);
  if (client === 'website') return 'Website';
  if (client === 'mobile') return 'Mobile app';
  return 'Not recorded';
}
