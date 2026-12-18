import Link from 'next/link';
import Image from 'next/image';

export type InactiveListingStub = {
  id: string;
  businessName: string;
  displayName: string;
  city?: string | null;
  status?: string | null;
  slug?: string | null;
};

type Props = {
  listing: InactiveListingStub;
};

function formatStatus(status?: string | null) {
  const value = (status || 'Pending').trim();
  if (!value) return 'Pending';
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export default function BusinessListingInactivePage({ listing }: Props) {
  const name = listing.displayName || listing.businessName || 'This business';
  const statusLabel = formatStatus(listing.status);
  const awaitingPhotos =
    String(listing.status || '')
      .trim()
      .toLowerCase() === 'awaiting photos';

  return (
    <main className="listing-inactive-page mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-5 py-16 text-center font-[family-name:var(--font-inter)] tracking-normal">
      <Link href="/" className="mb-8 inline-flex">
        <Image
          src="/brands/fb-mark-240.png"
          alt="FinderB"
          width={36}
          height={36}
          className="h-9 w-9"
          priority
        />
      </Link>

      <p className="text-sm font-medium text-[#6b7280]">
        {awaitingPhotos ? 'Listing needs a photo' : 'Listing not public yet'}
      </p>

      <h1 className="mt-2 text-2xl font-bold text-[#0a1520] sm:text-[1.75rem]">{name}</h1>

      <p className="mt-3 text-sm text-[#4b5563]">
        Status: <span className="font-semibold text-[#0a1520]">{statusLabel}</span>
      </p>

      <p className="mt-6 max-w-sm text-sm leading-relaxed text-[#4b5563]">
        {awaitingPhotos
          ? 'This business is approved, but FinderB only publishes storefronts with at least one photo. If you own this listing, sign in and add a cover or gallery image.'
          : 'If you own this business, your profile will be activated within 24 hours after review.'}
      </p>

      <Link
        href="/business/login"
        className="mt-6 inline-flex rounded-lg bg-[#153551] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f2840]"
      >
        Merchant login
      </Link>

      <div className="mt-8 flex items-center gap-4 text-sm">
        <Link href="/categories" className="font-medium text-[#153551] hover:underline">
          Browse categories
        </Link>
        <span className="text-[#d1d5db]" aria-hidden>
          ·
        </span>
        <Link href="/" className="font-medium text-[#6b7280] hover:text-[#153551]">
          Home
        </Link>
      </div>
    </main>
  );
}
