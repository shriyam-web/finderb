import { NextResponse } from 'next/server';
import { clearSiteConfigCache } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';

function dispatchAuthorized(request: Request): boolean {
  const configured = process.env.FINDERB_DISPATCH_SECRET?.trim();
  if (!configured) return true;
  const header =
    request.headers.get('x-finderb-dispatch') ||
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
    '';
  return header.trim() === configured;
}

/** FinderB Admin calls this after saving public contact, pricing, or feature flags. */
export async function POST(request: Request) {
  if (!dispatchAuthorized(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  clearSiteConfigCache();
  return NextResponse.json({ success: true });
}
