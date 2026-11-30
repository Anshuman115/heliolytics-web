/**
 * The one reader for each runtime setting. Startup validation, Node route handlers and
 * Edge middleware all read through it. It must stay free of imports and import-time
 * side effects: the container copies this file alone for the startup preload.
 */

export const PASSWORD_MAX_BYTES = 256;
export const SCRYPT_N = 32768;
export const SCRYPT_R = 8;
export const SCRYPT_P = 3;
export const SCRYPT_KEY_LENGTH = 32;
export const SCRYPT_MAX_MEMORY = 128 * 1024 * 1024;

const SECRET_HEX_PATTERN = /^[0-9a-f]{64}$/;
const API_KEY_KID_PATTERN = /^[a-z][a-z0-9-]{1,15}$/;
const WEB_KEY_KID = 'web';

/** The published signing vector secret. Never accepted as runtime config. */
export const EXAMPLE_SECRET_HEX =
  '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';

const PASSWORD_HASH_PATTERN = new RegExp(
  `^scrypt\\$N=${SCRYPT_N}\\$r=${SCRYPT_R}\\$p=${SCRYPT_P}\\$([0-9a-f]{32})\\$([0-9a-f]{64})$`,
);

/** @typedef {Record<string, string | undefined>} Env */

class RuntimeConfigError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'RuntimeConfigError';
  }
}

/**
 * @param {string} saltHex
 * @param {string} hashHex
 * @returns {string}
 */
export function encodePasswordHash(saltHex, hashHex) {
  return `scrypt$N=${SCRYPT_N}$r=${SCRYPT_R}$p=${SCRYPT_P}$${saltHex}$${hashHex}`;
}

/**
 * @param {string} encoded
 * @returns {{ saltHex: string, hashHex: string } | null}
 */
export function parsePasswordHash(encoded) {
  const match = PASSWORD_HASH_PATTERN.exec(encoded);
  if (!match) return null;
  return { saltHex: match[1], hashHex: match[2] };
}

/**
 * @param {Env} env
 * @param {string} field
 * @returns {string}
 */
function readRequired(env, field) {
  const raw = env[field];
  if (typeof raw !== 'string' || raw.length === 0) {
    throw new RuntimeConfigError(`Invalid ${field}: missing`);
  }
  return raw;
}

/**
 * @param {Env} env
 * @param {string} field
 * @returns {boolean}
 */
function readFlag(env, field) {
  const raw = env[field];
  if (raw === undefined || raw === '' || raw === 'false') return false;
  if (raw === 'true') return true;
  throw new RuntimeConfigError(`Invalid ${field}: expected true or false`);
}

/**
 * @param {Env} env
 * @returns {string}
 */
export function readPasswordHash(env) {
  const encoded = readRequired(env, 'HELIOLYTICS_WEB_PASSWORD_HASH');
  if (!parsePasswordHash(encoded)) {
    throw new RuntimeConfigError(
      `Invalid HELIOLYTICS_WEB_PASSWORD_HASH: expected scrypt with N=${SCRYPT_N} r=${SCRYPT_R} p=${SCRYPT_P}`,
    );
  }
  return encoded;
}

/**
 * @param {Env} env
 * @returns {string}
 */
export function readSessionSecret(env) {
  const secret = readRequired(env, 'HELIOLYTICS_SESSION_SECRET');
  if (!SECRET_HEX_PATTERN.test(secret)) {
    throw new RuntimeConfigError(
      'Invalid HELIOLYTICS_SESSION_SECRET: expected 64 lowercase hex characters',
    );
  }
  if (secret === EXAMPLE_SECRET_HEX) {
    throw new RuntimeConfigError('Invalid HELIOLYTICS_SESSION_SECRET: published example secret');
  }
  return secret;
}

/**
 * @param {Env} env
 * @returns {{ kid: string, secretHex: string }}
 */
export function readWebApiKey(env) {
  const raw = readRequired(env, 'HELIOLYTICS_WEB_API_KEY');
  const parts = raw.split('.');
  if (
    raw.includes(',') ||
    parts.length !== 2 ||
    !API_KEY_KID_PATTERN.test(parts[0]) ||
    !SECRET_HEX_PATTERN.test(parts[1])
  ) {
    throw new RuntimeConfigError(
      'Invalid HELIOLYTICS_WEB_API_KEY: expected one web.<64 lowercase hex> key',
    );
  }
  const [kid, secretHex] = parts;
  if (kid !== WEB_KEY_KID) {
    throw new RuntimeConfigError('Invalid HELIOLYTICS_WEB_API_KEY: kid must be web');
  }
  if (secretHex === EXAMPLE_SECRET_HEX) {
    throw new RuntimeConfigError('Invalid HELIOLYTICS_WEB_API_KEY: published example secret');
  }
  return { kid, secretHex };
}

/**
 * @param {Env} env
 * @returns {string}
 */
export function readApiUrl(env) {
  const raw = readRequired(env, 'API_INTERNAL_URL');
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new RuntimeConfigError('Invalid API_INTERNAL_URL: expected an http or https origin');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new RuntimeConfigError('Invalid API_INTERNAL_URL: expected an http or https origin');
  }
  if (url.username || url.password) {
    throw new RuntimeConfigError('Invalid API_INTERNAL_URL: must not embed credentials');
  }
  if (url.search || url.hash) {
    throw new RuntimeConfigError('Invalid API_INTERNAL_URL: must not include a query or fragment');
  }
  if (url.pathname !== '/') {
    throw new RuntimeConfigError('Invalid API_INTERNAL_URL: must be an origin without a path');
  }
  return url.origin;
}

/**
 * @param {Env} env
 * @returns {boolean}
 */
export function readTrustProxy(env) {
  return readFlag(env, 'TRUST_PROXY');
}

/**
 * @param {Env} env
 * @returns {boolean}
 */
export function readCookieSecure(env) {
  return readFlag(env, 'COOKIE_SECURE');
}

/**
 * Validate the web runtime environment before the server listens. Errors name
 * a field and a rule only; no submitted value is ever included.
 *
 * @param {Env} env
 */
export function validateRuntimeConfig(env) {
  readPasswordHash(env);
  const sessionSecret = readSessionSecret(env);
  const apiKey = readWebApiKey(env);
  if (apiKey.secretHex === sessionSecret) {
    throw new RuntimeConfigError(
      'Invalid HELIOLYTICS_SESSION_SECRET: must differ from the web API key',
    );
  }
  readApiUrl(env);

  const trustProxy = readTrustProxy(env);
  const cookieSecure = readCookieSecure(env);
  if (env.NODE_ENV === 'production' && !trustProxy) {
    throw new RuntimeConfigError('Invalid TRUST_PROXY: must be true in production');
  }
  if (env.NODE_ENV === 'production' && !cookieSecure) {
    throw new RuntimeConfigError('Invalid COOKIE_SECURE: must be true in production');
  }
}
