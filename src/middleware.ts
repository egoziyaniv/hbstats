import { NextRequest, NextResponse } from 'next/server';
import { isBlockedUserAgent } from '@/lib/bot-policy';

// Simple in-memory rate limiter for public endpoints
const publicRateMap = new Map<string, { count: number; resetAt: number }>();
const PUBLIC_RATE_LIMIT = 30; // requests per window
const PUBLIC_RATE_WINDOW_MS = 10_000; // 10 seconds

function checkPublicRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = publicRateMap.get(ip);
  if (!record || now > record.resetAt) {
    publicRateMap.set(ip, { count: 1, resetAt: now + PUBLIC_RATE_WINDOW_MS });
    return true;
  }
  record.count++;
  return record.count <= PUBLIC_RATE_LIMIT;
}

/**
 * Next.js Middleware — CSRF protection + rate limiting
 */
export function middleware(request: NextRequest) {
  const method = request.method.toUpperCase();
  const pathname = request.nextUrl.pathname;

  // Data-harvesting bots and scraping libraries get nothing (search engines and share previews pass).
  // robots.txt stays readable so polite crawlers can see they are excluded; the app's API is exempt.
  if (pathname !== '/robots.txt' && !pathname.startsWith('/api/mobile/') && isBlockedUserAgent(request.headers.get('user-agent'))) {
    return new NextResponse('Automated access is not permitted.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  // Rate limiting and CSRF below are API-only, as before the matcher was widened for the bot gate.
  if (!pathname.startsWith('/api/')) return NextResponse.next();

  // Rate limit public API endpoints (GET)
  if (method === 'GET' && pathname.startsWith('/api/') && !pathname.startsWith('/api/admin/')) {
    // X-Real-IP is nginx's $remote_addr (unspoofable); the first X-Forwarded-For
    // element is client-supplied, so it must not be the rate-limit key.
    const ip = request.headers.get('x-real-ip')?.trim() || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!checkPublicRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
  }

  // CSRF: only check mutating requests
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return NextResponse.next();
  }

  // Validate CSRF via Origin/Referer
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const source = origin || (referer ? extractOrigin(referer) : null);

  // No origin = likely same-origin or server-side request
  if (!source) {
    return NextResponse.next();
  }

  const host = request.headers.get('host') || 'localhost';
  // Exact-origin allowlist. `source` is always a bare origin (scheme://host[:port])
  // — the Origin header has no path, and extractOrigin() returns URL.origin — so
  // we compare for equality. A prefix match (startsWith) would let a look-alike
  // domain like https://hbs.co.il.evil.com slip past.
  const allowedOrigins = [
    `http://${host}`,
    `https://${host}`,
    'http://localhost:8011',
    'http://127.0.0.1:8011',
    'http://localhost:3000',
    process.env.NEXT_PUBLIC_APP_URL,
  ]
    .filter(Boolean)
    .map((o) => o!.replace(/\/+$/, '')); // tolerate a trailing slash in env config

  if (allowedOrigins.includes(source)) {
    return NextResponse.next();
  }

  return NextResponse.json(
    { error: 'CSRF validation failed' },
    { status: 403 }
  );
}

function extractOrigin(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.origin;
  } catch {
    return null;
  }
}

export const config = {
  // Everything except build assets and static files (the bot gate covers pages; CSRF/rate limits stay /api-only by their own checks).
  matcher: ['/((?!_next/static|_next/image|favicon\\.ico|uploads/|icons/).*)'],
};
