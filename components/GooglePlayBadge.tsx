import { PLAY_STORE_URL } from '@/lib/playStore';

/** Official “Get it on Google Play” badge. Keep the artwork as Google ships it. */
export default function GooglePlayBadge({ className = 'h-14 w-auto' }: { className?: string }) {
  return (
    <a
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex shrink-0 transition-transform hover:-translate-y-0.5"
      title="Get it on Google Play"
    >
      <img src="/brands/google-play-badge.svg" alt="Get it on Google Play" className={className} />
    </a>
  );
}
