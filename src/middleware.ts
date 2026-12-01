import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const COOKIE_NAME = 'pgp_session';

function parseJWTPayload(token: string): Record<string, any> | null {
  try {
    const [, body] = token.split('.');
    if (!body) return null;
    const pad = body.length % 4;
    const padded = pad ? body + '='.repeat(4 - pad) : body;
    return JSON.parse(Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isLoginPage   = pathname.startsWith('/login');
  const isExcelExport = pathname.startsWith('/excel-export');
  const isPublic      = isLoginPage || isExcelExport;
  const isPrestadorArea = pathname.startsWith('/prestador');

  const isLocalBypass = process.env.NEXT_PUBLIC_LOCAL_BYPASS === 'true';

  if (isLocalBypass) {
    if (isLoginPage) {
      const hasCookie = !!request.cookies.get(COOKIE_NAME)?.value;
      if (hasCookie) {
        const url = request.nextUrl.clone();
        url.pathname = '/';
        return NextResponse.redirect(url);
      }
    }
    return NextResponse.next({ request });
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const hasCookie = !!token;

  if (!hasCookie && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  if (hasCookie && token) {
    const payload = parseJWTPayload(token);
    const rol = payload?.rol as string | undefined;

    if (isLoginPage) {
      const url = request.nextUrl.clone();
      url.pathname = rol === 'prestador' ? '/prestador' : '/';
      return NextResponse.redirect(url);
    }

    // Prestadores solo pueden acceder a /prestador
    if (rol === 'prestador' && !isPrestadorArea) {
      const url = request.nextUrl.clone();
      url.pathname = '/prestador';
      return NextResponse.redirect(url);
    }

    // No-prestadores no pueden acceder a /prestador
    if (rol && rol !== 'prestador' && isPrestadorArea) {
      const url = request.nextUrl.clone();
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
};
