'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import {
  BUSINESS_IMAGE_FALLBACK,
  getBusinessListingImage,
} from '@/lib/businessMapping';

type BusinessListingImageProps = Omit<ImageProps, 'src'> & {
  business: {
    profilePictureUrl?: string | null;
    image?: string | null;
    images?: unknown;
  };
  src?: string | null;
};

function isPlaceholderSrc(src: string | null | undefined) {
  if (!src) return true;
  const trimmed = src.trim();
  if (!trimmed) return true;
  return (
    trimmed === BUSINESS_IMAGE_FALLBACK ||
    trimmed.endsWith('/fallback.jpg') ||
    trimmed.endsWith('/image-not-available.svg')
  );
}

function Placeholder({
  fill,
  className,
  style,
  width,
  height,
}: {
  fill?: boolean;
  className?: string;
  style?: React.CSSProperties;
  width?: number | `${number}`;
  height?: number | `${number}`;
}) {
  return (
    <div
      className={`${fill ? 'absolute inset-0' : ''} flex items-center justify-center bg-zinc-100 text-center ${className || ''}`}
      style={{
        ...style,
        width: fill ? undefined : width,
        height: fill ? undefined : height,
      }}
      role="img"
      aria-label="Image not available"
    >
      <span className="px-2 text-[11px] font-medium leading-tight text-zinc-500 sm:text-xs">
        Image not available
      </span>
    </div>
  );
}

/** Listing photo with a professional placeholder when missing or broken — never a stock photo. */
export default function BusinessListingImage({
  business,
  src,
  alt,
  onError,
  fill,
  className,
  style,
  width,
  height,
  ...props
}: BusinessListingImageProps) {
  const realSrc =
    (typeof src === 'string' && src.trim() && !isPlaceholderSrc(src) ? src.trim() : null) ||
    getBusinessListingImage(business) ||
    null;
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const failed = Boolean(realSrc && failedFor === realSrc);

  if (!realSrc || failed || isPlaceholderSrc(realSrc)) {
    return (
      <Placeholder
        fill={fill}
        className={className}
        style={style}
        width={width}
        height={height}
      />
    );
  }

  return (
    <Image
      {...props}
      fill={fill}
      width={width}
      height={height}
      className={className}
      style={style}
      src={realSrc}
      alt={alt}
      onError={(event) => {
        setFailedFor(realSrc);
        onError?.(event);
      }}
    />
  );
}
