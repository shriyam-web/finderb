import { NextResponse } from 'next/server';
import { listPackages } from '@/lib/promotions/service';
import { PUBLIC_PROMOTION_PACKAGES } from '@/lib/promotions/publicCatalog';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const packages = await listPackages(false);
  if (!Array.isArray(packages)) {
    return NextResponse.json({ success: true, packages: PUBLIC_PROMOTION_PACKAGES });
  }
  return NextResponse.json({
    success: true,
    packages: packages.map((item) => ({
      id: item.id,
      name: item.name,
      durationDays: item.durationDays,
      coverage: item.coverage,
      priceInr: item.priceInr,
      referenceInr: item.referenceInr,
      discountPercent: item.discountPercent,
      reach: item.reach,
      views: item.views,
      visits: item.visits,
      popular: item.popular,
    })),
  });
}
