import { Suspense } from 'react';
import { HomeView } from '@/components/ecommerce/customer/HomeView';

export default function EcommerceHomePage() {
  return (
    <Suspense fallback={<div className="fb-wrap py-16 text-sm text-[#6d675f]">Loading Store…</div>}>
      <HomeView />
    </Suspense>
  );
}
