import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { safeRedirectPath } from '@/lib/auth/redirect';
import { readSessionSecret } from '@/lib/auth/runtime_config.mjs';
import { renewSession, SESSION_COOKIE, verifySession } from '@/lib/auth/session';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/about')
  ) {
    return NextResponse.next();
  }

  const secret = readSessionSecret(process.env);
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value, secret);
  const onLogin = pathname.startsWith('/login');

  if (session === null) {
    if (onLogin) return NextResponse.next();
    const login = new URL('/login', request.url);
    if (pathname !== '/') login.searchParams.set('from', pathname);
    return NextResponse.redirect(login);
  }

  const response = onLogin
    ? NextResponse.redirect(new URL(safeRedirectPath(request.nextUrl.searchParams.get('from')), request.url))
    : NextResponse.next();
  const renewed = await renewSession(session, secret);
  if (renewed) response.cookies.set(renewed);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
