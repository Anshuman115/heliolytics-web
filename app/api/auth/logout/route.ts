import { cookies } from 'next/headers';
import { clearedSessionCookie } from '@/lib/auth/session';

export async function POST() {
  cookies().set(clearedSessionCookie());
  return Response.json({ ok: true });
}
