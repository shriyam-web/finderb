import AsyncStorage from '@react-native-async-storage/async-storage';

export const REGISTER_DRAFT_KEY = 'finderb-business-register-draft-v1';

export type MobileRegisterDraft = {
  step: 1 | 2 | 3;
  reached: 1 | 2 | 3;
  form: Record<string, string>;
  emailProof: string;
  emailProofFor: string;
  mobileProof: string;
  mobileProofFor: string;
  useMobileForWhatsApp: boolean;
  whatsapp: string;
  whatsappProof: string;
  whatsappProofFor: string;
  pin: { lat: number; lng: number } | null;
  photos: string[];
  customDisplayName: boolean;
  parentId: string | null;
  subId: string | null;
  leafId: string | null;
  categoryQuery: string;
};

export async function readMobileRegisterDraft(): Promise<MobileRegisterDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(REGISTER_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MobileRegisterDraft;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function writeMobileRegisterDraft(draft: MobileRegisterDraft) {
  try {
    await AsyncStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    try {
      await AsyncStorage.setItem(
        REGISTER_DRAFT_KEY,
        JSON.stringify({ ...draft, photos: [] }),
      );
    } catch {
      /* keep going without a saved draft */
    }
  }
}

export async function clearMobileRegisterDraft() {
  try {
    await AsyncStorage.removeItem(REGISTER_DRAFT_KEY);
  } catch {
    /* ignore */
  }
}
