import { Suspense } from 'react';
import { CategoryView } from '@/components/ecommerce/customer/CategoryView';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<div className="fb-wrap py-16 text-sm">Loading category…</div>}>
      <CategoryView slug={slug} />
    </Suspense>
  );
}
