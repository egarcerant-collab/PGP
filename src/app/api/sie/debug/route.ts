import { NextResponse } from 'next/server';

const SIE_BASE = process.env.SIE_URL ?? 'http://asdempleados.dusakawiepsi.com:8080/sie_dusakawi';
const SIE_USER = process.env.SIE_USER ?? '';
const SIE_PASS = process.env.SIE_PASS ?? '';

export async function GET() {
  try {
    // 1. GET login page
    const r1 = await fetch(`${SIE_BASE}/login.xhtml`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      redirect: 'follow',
    });
    const cookies1 = r1.headers.getSetCookie?.() ?? [];
    const html1 = await r1.text();
    const cookieStr = cookies1.map(c => c.split(';')[0]).join('; ');

    // Extraer ViewState
    const vsMatch = html1.match(/name="javax\.faces\.ViewState"[^>]*value="([^"]+)"/);
    const viewState = vsMatch?.[1] ?? '';

    // Extraer form ID y campos
    const textInputs = [...html1.matchAll(/name="([^"]+)"[^>]*type="text"|type="text"[^>]*name="([^"]+)"/g)]
      .map(m => m[1] ?? m[2]).filter(Boolean);
    const passInput = (html1.match(/name="([^"]+)"[^>]*type="password"/)
      ?? html1.match(/type="password"[^>]*name="([^"]+)"/))?.[1] ?? '?';
    const formId = textInputs[0]?.includes(':') ? textInputs[0].split(':')[0] : 'j_idt18';

    // Extraer botón submit
    const submitBtn = (html1.match(/name="([^"]+)"[^>]*type="submit"/)
      ?? html1.match(/<button[^>]+name="([^"]+)"[^>]*type="submit"/)
      ?? html1.match(/type="submit"[^>]*name="([^"]+)"/))?.[1]
      ?? `${formId}:j_idt40`;

    // 2. POST login con botón incluido
    const body = new URLSearchParams({
      [formId]: formId,
      [textInputs[0] ?? 'user']: SIE_USER,
      [passInput]: SIE_PASS,
      [textInputs[1] ?? 'year']: '2026',
      [submitBtn]: '',
      'javax.faces.ViewState': viewState,
    });

    const loginUrl = `${SIE_BASE}/login.xhtml`;
    const r2 = await fetch(loginUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': cookieStr,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': loginUrl,
        'Origin': SIE_BASE,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-CO,es;q=0.9',
      },
      body: body.toString(),
      redirect: 'follow',
    });

    const html2 = await r2.text();

    return NextResponse.json({
      step1: {
        status: r1.status,
        finalUrl: r1.url,
        cookies: cookies1,
        formId,
        textInputs,
        passInput,
        submitBtn,
        viewState: viewState.substring(0, 50),
      },
      postBody: body.toString().replace(SIE_PASS, '***'),
      step2: {
        status: r2.status,
        finalUrl: r2.url,
        hasLogout: html2.includes('logout'),
        hasCerrarSesion: html2.includes('Cerrar Sesi'),
        hasLoginForm: html2.includes('type="password"'),
        hasIngrese: html2.includes('ingrese al sistema'),
        errorMsg: html2.match(/class="[^"]*error[^"]*"[^>]*>([^<]+)/i)?.[1]?.trim()
          ?? html2.match(/class="[^"]*message[^"]*"[^>]*>([^<]+)/i)?.[1]?.trim()
          ?? html2.match(/class="[^"]*alert[^"]*"[^>]*>([^<]+)/i)?.[1]?.trim(),
        bodyText: html2.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').substring(500, 1500),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message, stack: e.stack }, { status: 500 });
  }
}
