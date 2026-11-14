import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sign } from '../lib/api/signing';

type Vector = {
  id: string;
  kid: string;
  secretHex: string;
  ts: number;
  nonce: string;
  method: string;
  escapedPath: string;
  rawQuery: string;
  contentType: string;
  bodyBase64: string;
  canonicalText: string;
  bodySha256: string;
  signature: string;
  authHeader: string;
};

// Committed fixture bytes copied from the Go implementation.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/signing.json', import.meta.url), 'utf8'),
) as { vectors: Vector[] };

describe('signing vectors', () => {
  for (const vector of fixture.vectors) {
    it(`reproduces ${vector.id} exactly`, () => {
      const signed = sign({
        kid: vector.kid,
        secretHex: vector.secretHex,
        ts: vector.ts,
        nonce: vector.nonce,
        method: vector.method,
        escapedPath: vector.escapedPath,
        rawQuery: vector.rawQuery,
        contentType: vector.contentType,
        body: Buffer.from(vector.bodyBase64, 'base64'),
      });
      expect(signed.canonicalText).toBe(vector.canonicalText);
      expect(signed.bodySha256).toBe(vector.bodySha256);
      expect(signed.signature).toBe(vector.signature);
      expect(signed.authHeader).toBe(vector.authHeader);
    });
  }
});
