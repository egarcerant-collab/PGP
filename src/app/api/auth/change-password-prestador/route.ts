import { NextResponse } from 'next/server';
import { COOKIE_NAME, hashPassword, signJWT } from '@/lib/auth-drive';
import { getDrive, readJson, writeJson, ROOT_FOLDER_ID } from '@/lib/gdrive';
import { getCurrentUser } from '@/lib/get-current-user';
import { PRESTADORES_CATALOG } from '../login-prestador/route';

type PrestadorPasswords = Record<string, { hash: string; changedAt: string }>;

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser || currentUser.rol !== 'prestador') {
      return NextResponse.json({ message: 'No autorizado.' }, { status: 403 });
    }

    const { newPassword, confirmPassword } = await request.json();

    if (!newPassword || newPassword.length < 8) {
      return NextResponse.json({ message: 'La contraseña debe tener al menos 8 caracteres.' }, { status: 400 });
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ message: 'Las contraseñas no coinciden.' }, { status: 400 });
    }
    if (newPassword === currentUser.id) {
      return NextResponse.json({ message: 'La nueva contraseña no puede ser igual al NIT.' }, { status: 400 });
    }

    const drive = getDrive();
    const passwords: PrestadorPasswords =
      (await readJson<PrestadorPasswords>(drive, ROOT_FOLDER_ID, 'prestador_passwords.json')) ?? {};
    passwords[currentUser.id] = { hash: hashPassword(newPassword), changedAt: new Date().toISOString() };
    await writeJson(drive, ROOT_FOLDER_ID, 'prestador_passwords.json', passwords);

    const match = PRESTADORES_CATALOG.find(p => p.nit === currentUser.id);
    const token = signJWT({
      id: currentUser.id,
      email: currentUser.email,
      nombre: match?.nombre ?? currentUser.nombre,
      rol: 'prestador',
      mustChangePassword: false,
    });

    const response = NextResponse.json({ success: true });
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
