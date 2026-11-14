import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../lib/auth/password.mjs';
import { PASSWORD_MAX_BYTES, readPasswordHash } from '../lib/auth/runtime_config.mjs';

describe('password verification', () => {
  it('accepts only the exact password', async () => {
    const encoded = await hashPassword(' exact password ');
    expect(readPasswordHash({ HELIOLYTICS_WEB_PASSWORD_HASH: encoded })).toBe(encoded);
    await expect(verifyPassword(' exact password ', encoded)).resolves.toBe(true);
    await expect(verifyPassword('exact password', encoded)).resolves.toBe(false);
  });

  it('rejects malformed hashes', async () => {
    await expect(verifyPassword('password', 'scrypt$broken')).resolves.toBe(false);
  });

  it('enforces the UTF-8 byte limit on both hashing and verification', async () => {
    const tooLong = '\u00e9'.repeat(PASSWORD_MAX_BYTES / 2 + 1);
    await expect(hashPassword(tooLong)).rejects.toThrow(/exceeds 256 UTF-8 bytes/);
    await expect(verifyPassword(tooLong, await hashPassword('unused'))).resolves.toBe(false);
  });
});
