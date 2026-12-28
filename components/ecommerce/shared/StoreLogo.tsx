'use client';

export function StoreLogo({ size = 40 }: { size?: number }) {
  return (
    <img
      src="/brands/fb-mark-240.png"
      alt="FB"
      width={size}
      height={size}
      className="fb-logo text-only-keep"
      decoding="async"
      fetchPriority="high"
      onError={(event) => {
        const image = event.currentTarget;
        if (!image.src.includes('finderb-logo.png')) {
          image.src = '/brands/finderb-logo.png';
        }
      }}
    />
  );
}
