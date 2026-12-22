import { describe, expect, it } from 'vitest';
import {
  EXAMPLE_SECRET_HEX,
  encodePasswordHash,
  readApiUrl,
  readTrustProxy,
  readWebApiKey,
  validateRuntimeConfig,
} from '../lib/auth/runtime_config.mjs';

const PASSWORD_HASH = encodePasswordHash('11'.repeat(16), '22'.repeat(32));
const SESSION_SECRET = '3f'.repeat(32);
const WEB_SECRET = '5a'.repeat(32);

const validEnv: Record<string, string | undefined> = {
  NODE_ENV: 'production',
  HELIOLYTICS_WEB_PASSWORD_HASH: PASSWORD_HASH,
  HELIOLYTICS_SESSION_SECRET: SESSION_SECRET,
  HELIOLYTICS_WEB_API_KEY: `web.${WEB_SECRET}`,
  API_INTERNAL_URL: 'http://127.0.0.1:8080',
  TRUST_PROXY: 'true',
  COOKIE_SECURE: 'true',
};

function failure(env: Record<string, string | undefined>): string {
  try {
    validateRuntimeConfig(env);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error('validateRuntimeConfig accepted an invalid environment');
}

describe('runtime configuration', () => {
  it('accepts a complete production set and reads each setting from it', () => {
    expect(() => validateRuntimeConfig(validEnv)).not.toThrow();
    expect(readTrustProxy(validEnv)).toBe(true);
    expect(readApiUrl(validEnv)).toBe('http://127.0.0.1:8080');
    expect(readWebApiKey(validEnv)).toEqual({ kid: 'web', secretHex: WEB_SECRET });
  });

  it('reports the first missing field when nothing is configured', () => {
    expect(() => validateRuntimeConfig({})).toThrow(/Invalid HELIOLYTICS_WEB_PASSWORD_HASH: missing/);
  });

  it('requires each field by name', () => {
    expect(failure({ ...validEnv, HELIOLYTICS_WEB_PASSWORD_HASH: undefined })).toMatch(/HELIOLYTICS_WEB_PASSWORD_HASH/);
    expect(failure({ ...validEnv, HELIOLYTICS_SESSION_SECRET: undefined })).toMatch(/HELIOLYTICS_SESSION_SECRET/);
    expect(failure({ ...validEnv, HELIOLYTICS_WEB_API_KEY: undefined })).toMatch(/HELIOLYTICS_WEB_API_KEY/);
    expect(failure({ ...validEnv, API_INTERNAL_URL: undefined })).toMatch(/API_INTERNAL_URL/);
  });

  it('reads the web key only from HELIOLYTICS_WEB_API_KEY', () => {
    const retiredEnv: Record<string, string | undefined> = { ...validEnv };
    delete retiredEnv.HELIOLYTICS_WEB_API_KEY;
    const message = failure({ ...retiredEnv, HELIOLYTICS_API_KEY: `web.${WEB_SECRET}` });
    expect(message).toMatch(/Invalid HELIOLYTICS_WEB_API_KEY: missing/);
    expect(message).not.toContain(WEB_SECRET);
  });

  it('treats an empty web key as missing', () => {
    expect(failure({ ...validEnv, HELIOLYTICS_WEB_API_KEY: '' }))
      .toMatch(/Invalid HELIOLYTICS_WEB_API_KEY: missing/);
  });

  it('does not accept a phone key', () => {
    const webKeyOnly: Record<string, string | undefined> = { ...validEnv };
    delete webKeyOnly.HELIOLYTICS_WEB_API_KEY;
    expect(failure({ ...webKeyOnly, HELIOLYTICS_PHONE_API_KEY: `phone.${WEB_SECRET}` }))
      .toMatch(/Invalid HELIOLYTICS_WEB_API_KEY: missing/);
  });

  it('rejects a plaintext or differently parameterised password verifier', () => {
    expect(failure({ ...validEnv, HELIOLYTICS_WEB_PASSWORD_HASH: 'hunter2' })).toMatch(/HELIOLYTICS_WEB_PASSWORD_HASH/);
    expect(
      failure({
        ...validEnv,
        HELIOLYTICS_WEB_PASSWORD_HASH: `scrypt$N=16384$r=8$p=3$${'11'.repeat(16)}$${'22'.repeat(32)}`,
      }),
    ).toMatch(/HELIOLYTICS_WEB_PASSWORD_HASH/);
    expect(
      failure({
        ...validEnv,
        HELIOLYTICS_WEB_PASSWORD_HASH: `scrypt$N=32768$r=8$p=1$${'11'.repeat(16)}$${'22'.repeat(32)}`,
      }),
    ).toMatch(/HELIOLYTICS_WEB_PASSWORD_HASH/);
  });

  it('rejects a malformed session secret', () => {
    expect(failure({ ...validEnv, HELIOLYTICS_SESSION_SECRET: SESSION_SECRET.toUpperCase() }))
      .toMatch(/HELIOLYTICS_SESSION_SECRET/);
    expect(failure({ ...validEnv, HELIOLYTICS_SESSION_SECRET: '3f'.repeat(16) }))
      .toMatch(/HELIOLYTICS_SESSION_SECRET/);
  });

  it('accepts only one web key and refuses a key ring', () => {
    const malformed = failure({ ...validEnv, HELIOLYTICS_WEB_API_KEY: `web.${WEB_SECRET.toUpperCase()}` });
    expect(malformed).toMatch(/HELIOLYTICS_WEB_API_KEY/);
    expect(malformed).not.toContain(WEB_SECRET);
    expect(failure({ ...validEnv, HELIOLYTICS_WEB_API_KEY: `web.${WEB_SECRET.slice(1)}` }))
      .toMatch(/HELIOLYTICS_WEB_API_KEY/);
    expect(failure({ ...validEnv, HELIOLYTICS_WEB_API_KEY: WEB_SECRET }))
      .toMatch(/HELIOLYTICS_WEB_API_KEY/);
    expect(failure({ ...validEnv, HELIOLYTICS_WEB_API_KEY: `web.${WEB_SECRET},phone.${'6b'.repeat(32)}` }))
      .toMatch(/HELIOLYTICS_WEB_API_KEY/);
    expect(failure({ ...validEnv, HELIOLYTICS_WEB_API_KEY: `phone.${WEB_SECRET}` }))
      .toMatch(/kid must be web/);
  });

  it('refuses the published example secret for either secret', () => {
    for (const env of [
      { ...validEnv, HELIOLYTICS_WEB_API_KEY: `web.${EXAMPLE_SECRET_HEX}` },
      { ...validEnv, HELIOLYTICS_SESSION_SECRET: EXAMPLE_SECRET_HEX },
    ]) {
      const message = failure(env);
      expect(message).toMatch(/published example secret/);
      expect(message).not.toContain(EXAMPLE_SECRET_HEX);
    }
  });

  it('refuses a session secret equal to the web API key', () => {
    expect(failure({ ...validEnv, HELIOLYTICS_SESSION_SECRET: WEB_SECRET }))
      .toMatch(/must differ from the web API key/);
  });

  it('rejects an unusable API origin', () => {
    expect(failure({ ...validEnv, API_INTERNAL_URL: 'ftp://api:21' })).toMatch(/API_INTERNAL_URL/);
    expect(failure({ ...validEnv, API_INTERNAL_URL: 'not a url' })).toMatch(/API_INTERNAL_URL/);
    expect(failure({ ...validEnv, API_INTERNAL_URL: 'http://user:pass@api:8080' })).toMatch(/API_INTERNAL_URL/);
    expect(failure({ ...validEnv, API_INTERNAL_URL: 'http://api:8080?x=1' })).toMatch(/API_INTERNAL_URL/);
  });

  it('accepts only a root API origin without a path prefix', () => {
    expect(readApiUrl({ API_INTERNAL_URL: 'http://api:8080/' })).toBe('http://api:8080');
    for (const path of ['/prefix', '/prefix/', '/%61pi']) {
      expect(failure({ ...validEnv, API_INTERNAL_URL: `http://api:8080${path}` }))
        .toMatch(/API_INTERNAL_URL/);
    }
  });

  it('never silently defaults a malformed boolean', () => {
    for (const NODE_ENV of ['production', 'development']) {
      expect(failure({ ...validEnv, NODE_ENV, TRUST_PROXY: 'yes' })).toMatch(/Invalid TRUST_PROXY/);
      expect(failure({ ...validEnv, NODE_ENV, COOKIE_SECURE: '1' })).toMatch(/Invalid COOKIE_SECURE/);
    }
  });

  it('refuses an insecure production mode', () => {
    expect(failure({ ...validEnv, TRUST_PROXY: 'false' })).toMatch(/TRUST_PROXY: must be true in production/);
    expect(failure({ ...validEnv, COOKIE_SECURE: 'false' })).toMatch(/COOKIE_SECURE: must be true in production/);
  });

  it('accepts an explicit local development mode without claiming a trusted peer', () => {
    const localEnv = { ...validEnv, NODE_ENV: 'development', TRUST_PROXY: 'false', COOKIE_SECURE: 'false' };
    expect(() => validateRuntimeConfig(localEnv)).not.toThrow();
    expect(readTrustProxy(localEnv)).toBe(false);
  });
});
