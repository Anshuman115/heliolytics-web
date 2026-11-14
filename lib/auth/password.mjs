import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import {
  PASSWORD_MAX_BYTES,
  SCRYPT_KEY_LENGTH,
  SCRYPT_MAX_MEMORY,
  SCRYPT_N,
  SCRYPT_P,
  SCRYPT_R,
  encodePasswordHash,
  parsePasswordHash,
} from './runtime_config.mjs';

const scrypt = promisify(nodeScrypt);

/**
 * @param {Buffer} password
 * @param {Buffer} salt
 * @returns {Promise<Buffer>}
 */
function deriveKey(password, salt) {
  return /** @type {Promise<Buffer>} */ (
    scrypt(password, salt, SCRYPT_KEY_LENGTH, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      maxmem: SCRYPT_MAX_MEMORY,
    })
  );
}

/**
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password) {
  const passwordBytes = Buffer.from(password, 'utf8');
  if (passwordBytes.length > PASSWORD_MAX_BYTES) {
    throw new Error(`Password exceeds ${PASSWORD_MAX_BYTES} UTF-8 bytes.`);
  }
  const salt = randomBytes(16);
  const key = await deriveKey(passwordBytes, salt);
  return encodePasswordHash(salt.toString('hex'), key.toString('hex'));
}

/**
 * @param {string} password
 * @param {string} encoded
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, encoded) {
  const passwordBytes = Buffer.from(password, 'utf8');
  if (passwordBytes.length > PASSWORD_MAX_BYTES) return false;
  const parsed = parsePasswordHash(encoded);
  if (!parsed) return false;
  const derived = await deriveKey(passwordBytes, Buffer.from(parsed.saltHex, 'hex'));
  return timingSafeEqual(derived, Buffer.from(parsed.hashHex, 'hex'));
}
