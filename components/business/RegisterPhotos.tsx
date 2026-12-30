'use client';

import { useRef, useState } from 'react';
import { Camera, ImagePlus, X } from 'lucide-react';
import { MerchantFieldError } from '@/components/business/MerchantFieldError';
import { FREE_LISTING_PHOTO_LIMIT } from '@/lib/pricing/growthPro';

async function fileToJpegDataUri(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not read that photo.'));
      img.src = objectUrl;
    });
    const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not read that photo.');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function RegisterPhotos({
  photos,
  onChange,
  error,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const room = FREE_LISTING_PHOTO_LIMIT - photos.length;

  const addFiles = async (files: FileList | null) => {
    if (!files?.length || busy) return;
    setBusy(true);
    setLocalError('');
    try {
      const next = [...photos];
      for (const file of Array.from(files).slice(0, Math.max(0, room))) {
        if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
          setLocalError('Choose a JPG, PNG or WebP photo.');
          continue;
        }
        next.push(await fileToJpegDataUri(file));
      }
      onChange(next.slice(0, FREE_LISTING_PHOTO_LIMIT));
    } catch {
      setLocalError('Could not read that photo. Try another one.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
      if (cameraRef.current) cameraRef.current.value = '';
    }
  };

  return (
    <div id="field-photos" className="space-y-3">
      <div>
        <p className="merchant-auth-label">Business photos</p>
        <p className="mt-1 text-xs leading-relaxed text-[#64748b]">
          Start with a photo of the shop front if you can. Counter or work photos also help. You can add up to{' '}
          {FREE_LISTING_PHOTO_LIMIT} now, and more later from the dashboard.
        </p>
      </div>
      {room > 0 ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#153551] px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Camera size={16} />
            Take photo
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#cfe0f1] bg-[#f3f8fd] px-3 py-2.5 text-sm font-semibold text-[#215481] disabled:opacity-50"
          >
            <ImagePlus size={16} />
            Choose from gallery
          </button>
        </div>
      ) : null}
      <div className="grid grid-cols-3 gap-2">
        {photos.map((photo, index) => (
          <div key={`${index}-${photo.slice(0, 24)}`} className="relative aspect-square overflow-hidden rounded-xl border border-[#dfe6ee] bg-[#f8fafc]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt={`Business photo ${index + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(photos.filter((_, i) => i !== index))}
              className="absolute right-1.5 top-1.5 rounded-full bg-white/95 p-1 text-[#153551]"
              aria-label={`Remove photo ${index + 1}`}
            >
              <X size={14} />
            </button>
          </div>
        ))}
        {room > 0 ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#cfd8e3] bg-white text-[#215481] disabled:opacity-50"
          >
            <ImagePlus size={20} />
            <span className="text-[11px] font-semibold">{busy ? 'Adding…' : 'Add photo'}</span>
          </button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(event) => void addFiles(event.target.files)}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => void addFiles(event.target.files)}
      />
      <MerchantFieldError message={error || localError} />
    </div>
  );
}
