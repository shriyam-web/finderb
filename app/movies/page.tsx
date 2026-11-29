import type { Metadata } from 'next';
import { buildPageMetadata, NO_INDEX_ROBOTS } from '@/lib/seoUtils';

export const metadata: Metadata = buildPageMetadata({
  title: 'Movies',
  description: 'FinderB movies and showtimes will roll out soon.',
  canonicalPath: '/movies',
  robots: NO_INDEX_ROBOTS,
});

export default function MoviesListingPage() {
  return (
    <div className="finderb-single-font min-h-[calc(100dvh-6.75rem)] bg-[#fafaf9] lg:min-h-screen">
      <main className="mx-auto flex max-w-xl flex-col items-start px-5 pt-28 pb-20 sm:px-6 lg:pt-32">
        <p className="text-sm font-medium text-[#215481]">Movies</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
          This feature will roll out soon
        </h1>
        <p className="mt-4 text-base leading-7 text-neutral-600">
          Movies and showtimes are not available on FinderB yet. This page will open when the feature is ready.
        </p>
      </main>
    </div>
  );
}
