import { cookies } from 'next/headers';
import { createLoginGuard } from '@/lib/auth/login_guard';
import { verifyPassword } from '@/lib/auth/password.mjs';
import { readPasswordHash, readSessionSecret, readTrustProxy } from '@/lib/auth/runtime_config.mjs';
import { issueSession } from '@/lib/auth/session';

const loginGuard = createLoginGuard({ trustedProxy: readTrustProxy(process.env) });

export async function POST(request: Request) {
  const decision = loginGuard.check(request);
  if (decision.status === 'invalid-client') {
    return Response.json({ error: 'Invalid client address' }, { status: 400 });
  }
  if (decision.status === 'limited') {
    return Response.json(
      { error: 'Too many attempts. Try again later.' },
      { status: 429, headers: { 'Retry-After': String(decision.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }
  if (
    typeof body !== 'object' ||
    body === null ||
    !('password' in body) ||
    typeof body.password !== 'string'
  ) {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }

  if (!(await verifyPassword(body.password, readPasswordHash(process.env)))) {
    return Response.json({ error: 'Wrong password' }, { status: 401 });
  }

  cookies().set(await issueSession(readSessionSecret(process.env)));
  return Response.json({ ok: true });
}
