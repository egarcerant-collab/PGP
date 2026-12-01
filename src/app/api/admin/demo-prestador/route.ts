import { NextResponse } from 'next/server';
import { getDrive, readJson, writeJson, ROOT_FOLDER_ID } from '@/lib/gdrive';
import { getCurrentUser } from '@/lib/get-current-user';

const DEMO_NIT = '999999999';

type Passwords = Record<string, { hash: string; changedAt: string; disabled?: boolean }>;

export async function GET(request: Request) {
  const currentUser = await getCurrentUser(request);
  if (!currentUser || (currentUser.rol !== 'superadmin' && currentUser.rol !== 'admin')) {
    return NextResponse.json({ message: 'No autorizado.' }, { status: 403 });
  }
  const drive = getDrive();
  const passwords: Passwords = (await readJson<Passwords>(drive, ROOT_FOLDER_ID, 'prestador_passwords.json')) ?? {};
  const entry = passwords[DEMO_NIT];
  return NextResponse.json({ enabled: entry ? !entry.disabled : false });
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser(request);
  if (!currentUser || (currentUser.rol !== 'superadmin' && currentUser.rol !== 'admin')) {
    return NextResponse.json({ message: 'No autorizado.' }, { status: 403 });
  }
  const { enabled } = await request.json();
  const drive = getDrive();
  const passwords: Passwords = (await readJson<Passwords>(drive, ROOT_FOLDER_ID, 'prestador_passwords.json')) ?? {};
  if (passwords[DEMO_NIT]) {
    passwords[DEMO_NIT].disabled = !enabled;
  }
  await writeJson(drive, ROOT_FOLDER_ID, 'prestador_passwords.json', passwords);
  return NextResponse.json({ success: true, enabled });
}

// DELETE — elimina todos los informes del prestador demo y deshabilita el acceso
export async function DELETE(request: Request) {
  const currentUser = await getCurrentUser(request);
  if (!currentUser || (currentUser.rol !== 'superadmin' && currentUser.rol !== 'admin')) {
    return NextResponse.json({ message: 'No autorizado.' }, { status: 403 });
  }
  const drive = getDrive();

  // Eliminar informes demo
  const informes: any[] = (await readJson<any[]>(drive, ROOT_FOLDER_ID, 'informes.json')) ?? [];
  const before = informes.length;
  const cleaned = informes.filter(r => r.nit !== DEMO_NIT && r.prestador !== 'PRESTADOR DEMO');
  await writeJson(drive, ROOT_FOLDER_ID, 'informes.json', cleaned);

  // Deshabilitar acceso demo
  const passwords: Passwords = (await readJson<Passwords>(drive, ROOT_FOLDER_ID, 'prestador_passwords.json')) ?? {};
  if (passwords[DEMO_NIT]) passwords[DEMO_NIT].disabled = true;
  await writeJson(drive, ROOT_FOLDER_ID, 'prestador_passwords.json', passwords);

  return NextResponse.json({ success: true, removed: before - cleaned.length });
}
