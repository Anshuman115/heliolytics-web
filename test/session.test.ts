import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearedSessionCookie,
  issueSession,
  renewSession,
  SESSION_ABSOLUTE_SEC,
  SESSION_IDLE_SEC,
  verifySession,
} from '../lib/auth/session';

const secret = '11'.repeat(32);
const start = 1_800_000_000;

function at(sec: number) {
  vi.setSystemTime(sec * 1000);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  at(start);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('browser sessions', () => {
  it('issues a cookie that verifies until idle expiry', async () => {
    const cookie = await issueSession(secret);
    expect(cookie).toMatchObject({ name: 'heliolytics_session', maxAge: SESSION_IDLE_SEC, httpOnly: true, sameSite: 'lax', path: '/' });

    at(start + 1);
    await expect(verifySession(cookie.value, secret)).resolves.toEqual({
      issuedAt: start,
      expiresAt: start + SESSION_IDLE_SEC,
    });
  });

  it('rejects malformed, missing, wrongly signed and expired cookies', async () => {
    const { value } = await issueSession(secret);
    await expect(verifySession('123.signature', secret)).resolves.toBeNull();
    await expect(verifySession(undefined, secret)).resolves.toBeNull();
    await expect(verifySession(value, '22'.repeat(32))).resolves.toBeNull();
    at(start + SESSION_IDLE_SEC);
    await expect(verifySession(value, secret)).resolves.toBeNull();
  });

  it('renews near expiry without changing issuedAt', async () => {
    const { value } = await issueSession(secret);
    const renewalAt = start + SESSION_IDLE_SEC - 60;
    at(renewalAt);

    const renewal = await renewSession((await verifySession(value, secret))!, secret);

    expect(renewal).not.toBeNull();
    await expect(verifySession(renewal!.value, secret)).resolves.toEqual({
      issuedAt: start,
      expiresAt: renewalAt + SESSION_IDLE_SEC,
    });
  });

  it('caps renewal at the 30-day absolute expiry', async () => {
    const late = start + SESSION_ABSOLUTE_SEC - 60;
    at(late);

    const renewal = await renewSession({ issuedAt: start, expiresAt: late + 30 }, secret);

    expect(renewal?.maxAge).toBe(60);
    await expect(verifySession(renewal!.value, secret)).resolves.toEqual({
      issuedAt: start,
      expiresAt: start + SESSION_ABSOLUTE_SEC,
    });
  });

  it('marks cookies Secure only when COOKIE_SECURE is true', async () => {
    vi.stubEnv('COOKIE_SECURE', 'true');
    expect((await issueSession(secret)).secure).toBe(true);
    expect(clearedSessionCookie()).toMatchObject({ value: '', maxAge: 0, secure: true });
    vi.stubEnv('COOKIE_SECURE', 'false');
    expect((await issueSession(secret)).secure).toBe(false);
  });
});
