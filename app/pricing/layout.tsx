import type { Metadata } from 'next';
import PricingFontRoot from '@/components/pricing/PricingFontRoot';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Compare FinderB Growth, Pro, and Priority Plus plans for local businesses — search visibility, leads, analytics, and support.',
  alternates: { canonical: '/pricing' },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <PricingFontRoot>{children}</PricingFontRoot>;
}
