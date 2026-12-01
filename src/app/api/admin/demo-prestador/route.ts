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
