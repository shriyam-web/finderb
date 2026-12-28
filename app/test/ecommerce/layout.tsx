import type { Metadata } from 'next';
import { EcommerceProvider } from '@/lib/ecommerce/store';
import { NO_INDEX_ROBOTS } from '@/lib/seoUtils';
import '@/styles/ecommerce/fb-store.css';

export const metadata: Metadata = {
  title: 'Store preview',
  description: 'Store preview. Not for public indexing.',
  robots: NO_INDEX_ROBOTS,
};

export default function EcommerceRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <EcommerceProvider>
      <div className="fb-store">{children}</div>
    </EcommerceProvider>
  );
}
