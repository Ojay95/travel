import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CANONICAL_HOST = 'www.aventtur.com';

export function middleware(request: NextRequest) {
  const rawHost = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const hostname = rawHost.split(':')[0].toLowerCase();
  const proto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '');

  // Only enforce 301 HTTP -> HTTPS and non-www -> www on the live Aventtur domain,
  // preserving localhost and preview hosts.
  const isApexDomain = hostname === 'aventtur.com';
  const isHttpOnCanonical = hostname === CANONICAL_HOST && proto === 'http';

  if (isApexDomain || isHttpOnCanonical) {
    const redirectUrl = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL_HOST}`);
    return NextResponse.redirect(redirectUrl, 301);
  }

  const response = NextResponse.next();

  // Keep admin console and API endpoints out of search indexes
  if (
    request.nextUrl.pathname.startsWith('/admin') ||
    request.nextUrl.pathname.startsWith('/api')
  ) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.png|apple-touch-icon.png|manifest.json|sw.js|images/|assets/).*)',
  ],
};
