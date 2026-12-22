import { readCookieSecure } from './runtime_config.mjs';

export const SESSION_COOKIE = 'heliolytics_session';
export const SESSION_IDLE_SEC = 7 * 24 * 60 * 60;
export const SESSION_ABSOLUTE_SEC = 30 * 24 * 60 * 60;
const SESSION_RENEW_BELOW_SEC = 3 * 24 * 60 * 60;

export type Session = { issuedAt: number; expiresAt: number };

/** Accepted by both `cookies().set` and `NextResponse.cookies.set`. */
export type SessionCookie = {
  name: typeof SESSION_COOKIE;
  value: string;
  maxAge: number;
  httpOnly: true;
  secure: boolean;
  sameSite: 'lax';
  path: '/';
};

const encoder = new TextEncoder();

function nowSec(): number {
  return Math.floor(Date.now() / 1000);
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function hmacKey(secret: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', hexToBytes(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    usage,
  ]);
}

function payload(session: Session): Uint8Array<ArrayBuffer> {
  return encoder.encode(`${session.issuedAt}:${session.expiresAt}`);
}

function cookie(value: string, maxAge: number): SessionCookie {
  return {
    name: SESSION_COOKIE,
    value,
    maxAge,
    httpOnly: true,
    secure: readCookieSecure(process.env),
    sameSite: 'lax',
    path: '/',
  };
}

async function sessionCookie(session: Session, secret: string, now: number): Promise<SessionCookie> {
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret, 'sign'), payload(session));
  const signatureHex = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const value = `${session.issuedAt}.${session.expiresAt}.${signatureHex}`;
  return cookie(value, session.expiresAt - now);
}

export function issueSession(secret: string): Promise<SessionCookie> {
  const now = nowSec();
  return sessionCookie({ issuedAt: now, expiresAt: now + SESSION_IDLE_SEC }, secret, now);
}

export async function verifySession(token: string | undefined, secret: string): Promise<Session | null> {
  const match = /^(\d+)\.(\d+)\.([0-9a-f]{64})$/.exec(token ?? '');
  if (!match) return null;
  const now = nowSec();
  const issuedAt = Number(match[1]);
  const expiresAt = Number(match[2]);
  if (
    !Number.isSafeInteger(issuedAt) ||
    !Number.isSafeInteger(expiresAt) ||
    issuedAt > now ||
    expiresAt <= now ||
    expiresAt > issuedAt + SESSION_ABSOLUTE_SEC ||
    now >= issuedAt + SESSION_ABSOLUTE_SEC
  ) {
    return null;
  }
  const session = { issuedAt, expiresAt };
  const valid = await crypto.subtle.verify('HMAC', await hmacKey(secret, 'verify'), hexToBytes(match[3]), payload(session));
  return valid ? session : null;
}

export async function renewSession(session: Session, secret: string): Promise<SessionCookie | null> {
  const now = nowSec();
  if (session.expiresAt - now >= SESSION_RENEW_BELOW_SEC) return null;
  const expiresAt = Math.min(now + SESSION_IDLE_SEC, session.issuedAt + SESSION_ABSOLUTE_SEC);
  if (expiresAt <= now) return null;
  return sessionCookie({ issuedAt: session.issuedAt, expiresAt }, secret, now);
}

export function clearedSessionCookie(): SessionCookie {
  return cookie('', 0);
}
