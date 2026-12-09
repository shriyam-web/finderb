import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * www.finderb.com must serve /.well-known/assetlinks.json itself.
 * A redirect there makes Google Play fail the domain check.
 * Every other www path still moves to the apex.
 */
export function middleware(request: NextRequest) {
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase();
  if (host !== 'www.finderb.com') return NextResponse.next();
  if (request.nextUrl.pathname.startsWith('/.well-known/')) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.hostname = 'finderb.com';
  url.protocol = 'https:';
  url.port = '';
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: '/:path*',
};
