import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seoUtils';

export const metadata: Metadata = buildPageMetadata({
  title: 'Careers at FinderB',
  description: 'FinderB careers. There are no job openings currently.',
  canonicalPath: '/hirings',
});

export default function HiringsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
