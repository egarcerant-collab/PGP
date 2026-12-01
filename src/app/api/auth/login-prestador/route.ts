import { NextResponse } from 'next/server';
import { signJWT, COOKIE_NAME, hashPassword, verifyPassword } from '@/lib/auth-drive';
import { getDrive, readJson, writeJson, ROOT_FOLDER_ID } from '@/lib/gdrive';

export const PRESTADORES_CATALOG = [
  { nit: '901226064', nombre: 'IPS VITAL SALUD GUAJIRA S.A.S' },
  { nit: '901182049', nombre: 'GRUPO IMB IPS SAS-RIOHACHA' },
  { nit: '901182049', nombre: 'GRUPO IMB IPS SAS-URIBIA' },
  { nit: '800194798', nombre: 'ORGANIZACION CLINICA BONNADONA PREVENIR SAS' },
  { nit: '900986941', nombre: 'UNIPSSAM SAS' },
  { nit: '900030445', nombre: 'UROMIL' },
  { nit: '900745500', nombre: 'FESALUD DEL CESAR' },
  { nit: '825002902', nombre: 'PROBIENESTAR' },
  { nit: '900563455', nombre: 'INSTITUTO OFTANMOLOGICO DEL CESAR DR HECTOR MARQUEZ' },
  { nit: '999999999', nombre: 'PRESTADOR DEMO' },
];

type PrestadorPasswords = Record<string, { hash: string; changedAt: string; disabled?: boolean }>;

async function loadPrestadorPasswords(): Promise<PrestadorPasswords> {
  try {
    const drive = getDrive();
    return (await readJson<PrestadorPasswords>(drive, ROOT_FOLDER_ID, 'prestador_passwords.json')) ?? {};
  } catch {
    return {};
  }
}

// POST /api/auth/login-prestador  body: { nit, nombre, password }
export async function POST(request: Request) {
  try {
    const { nit, nombre, password } = await request.json();
    if (!nit || !password) {
      return NextResponse.json({ message: 'Selecciona un prestador e ingresa la contraseña.' }, { status: 400 });
    }

    // Buscar por NIT + nombre (para diferenciar sedes con mismo NIT)
    const nitTrim = nit.trim();
    let match = nombre
      ? PRESTADORES_CATALOG.find(p => p.nit === nitTrim && p.nombre === nombre.trim())
      : null;
    if (!match) match = PRESTADORES_CATALOG.find(p => p.nit === nitTrim);
    if (!match) {
      return NextResponse.json({ message: 'Prestador no reconocido.' }, { status: 401 });
    }

    const passwords = await loadPrestadorPasswords();
    const custom = passwords[nitTrim];

    if (custom?.disabled) {
      return NextResponse.json({ message: 'Acceso no disponible en este momento.' }, { status: 403 });
    }

    let mustChangePassword = false;

    if (custom) {
      if (!verifyPassword(password.trim(), custom.hash)) {
        return NextResponse.json({ message: 'Contraseña incorrecta.' }, { status: 401 });
      }
    } else {
      // Contraseña por defecto = NIT
      if (password.trim() !== nitTrim) {
        return NextResponse.json({ message: 'NIT o contraseña incorrectos.' }, { status: 401 });
      }
      mustChangePassword = true;
    }

    const token = signJWT({
      id: match.nit,
      email: `${match.nit}@prestador.pgp`,
      nombre: match.nombre,
      rol: 'prestador',
      mustChangePassword,
    });

    const response = NextResponse.json({
      success: true,
      mustChangePassword,
      user: { id: match.nit, nombre: match.nombre, rol: 'prestador' },
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
      path: '/',
    });

    return response;
  } catch (e: any) {
    return NextResponse.json({ message: e.message || 'Error interno.' }, { status: 500 });
  }
}

// GET — devuelve el catálogo de prestadores (sin contraseñas)
export async function GET() {
  return NextResponse.json(
    PRESTADORES_CATALOG.map(p => ({ nit: p.nit, nombre: p.nombre }))
  );
}
