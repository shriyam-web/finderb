import type { RegisterPin } from '@/components/business/RegisterMapPin';

export const REGISTER_DRAFT_KEY = 'finderb-business-register-draft-v1';

export type RegisterDraft = {
  mobile: string;
  showForm: boolean;
  step: number;
  formData: Record<string, string>;
  emailVerified: boolean;
  emailVerificationToken: string;
  mobileProof: string;
  mobileProofFor: string;
  useMobileForWhatsApp: boolean;
  whatsapp: string;
  whatsappProof: string;
  whatsappProofFor: string;
  mapPin: RegisterPin | null;
  photos: string[];
  customDisplayName: boolean;
};

export function readRegisterDraft(): RegisterDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(REGISTER_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RegisterDraft;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeRegisterDraft(draft: RegisterDraft) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    try {
      window.sessionStorage.setItem(
        REGISTER_DRAFT_KEY,
        JSON.stringify({ ...draft, photos: [] }),
      );
    } catch {
      /* keep going without a saved draft */
    }
  }
}

export function clearRegisterDraft() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(REGISTER_DRAFT_KEY);
  } catch {
    /* ignore */
  }
}
