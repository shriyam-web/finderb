/** Visual match for the Google Play badge. The FinderB app is not on the App Store yet. */
export default function AppStoreComingSoonBadge({ className = 'h-12 w-auto' }: { className?: string }) {
  return (
    <div className={`inline-flex shrink-0 ${className}`} role="img" aria-label="Coming soon to the App Store">
      <svg viewBox="0 0 168 54" className="h-full w-auto" xmlns="http://www.w3.org/2000/svg">
        <rect width="168" height="54" rx="8" fill="#100f0d" />
        <rect x="0.6" y="0.6" width="166.8" height="52.8" rx="7.4" fill="none" stroke="#a2a2a1" />
        <g transform="translate(14 13) scale(1.15)" fill="#fff">
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
        </g>
        <text x="50" y="22" fill="#fff" fontFamily="Arial, Helvetica, sans-serif" fontSize="9" letterSpacing="0.4">
          COMING SOON TO
        </text>
        <text x="50" y="40" fill="#fff" fontFamily="Arial, Helvetica, sans-serif" fontSize="18" fontWeight="600">
          App Store
        </text>
      </svg>
    </div>
  );
}
