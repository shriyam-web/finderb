import 'server-only';

import { effectiveMediaProvider } from '@/lib/media/runtime';
import { FREE_LISTING_PHOTO_LIMIT } from '@/lib/pricing/growthPro';

const DATA_URI = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const MAX_UPLOAD_BYTES = 4_000_000;

export function registrationPhotoList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

async function storeOneRegistrationPhoto(
  dataUri: string,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const match = DATA_URI.exec(dataUri);
  if (!match) return { ok: false, error: 'Choose a JPG, PNG or WebP photo.' };
  if (Math.floor((match[2].length * 3) / 4) > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'This photo is too large. Choose a smaller one.' };
  }

  if ((await effectiveMediaProvider()) === 's3') {
    const { storePublicImage } = await import('@/lib/media/store');
    return storePublicImage(Buffer.from(match[2], 'base64'), 'business');
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    return { ok: false, error: 'Photo upload is not available right now.' };
  }

  try {
    const form = new FormData();
    form.append('file', dataUri);
    form.append('upload_preset', uploadPreset);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: form,
    });
    const body = (await response.json().catch(() => null)) as { secure_url?: unknown } | null;
    if (response.ok && typeof body?.secure_url === 'string' && body.secure_url) {
      return { ok: true, url: body.secure_url };
    }
    console.error('[register photos] Cloudinary status', response.status);
  } catch (error) {
    console.error('[register photos]', error);
  }
  return { ok: false, error: 'Could not upload the photo. Please try again.' };
}

export async function storeRegistrationPhotos(
  photos: unknown,
): Promise<{ ok: true; urls: string[] } | { ok: false; error: string }> {
  const list = registrationPhotoList(photos);
  if (list.length < 1) {
    return { ok: false, error: 'Add at least one photo of your shop, counter, or work.' };
  }
  if (list.length > FREE_LISTING_PHOTO_LIMIT) {
    return {
      ok: false,
      error: `You can add up to ${FREE_LISTING_PHOTO_LIMIT} photos during registration.`,
    };
  }

  const urls: string[] = [];
  for (const photo of list) {
    const stored = await storeOneRegistrationPhoto(photo);
    if (!stored.ok) return stored;
    urls.push(stored.url);
  }
  return { ok: true, urls };
}
