import 'server-only';
import { createHash, createHmac } from 'node:crypto';

export const AUTH_HEADER = 'X-Heliolytics-Auth';
export const CONTENT_SHA256_HEADER = 'X-Heliolytics-Content-SHA256';

export type SignInput = {
  kid: string;
  secretHex: string;
  ts: number;
  nonce: string;
  method: string;
  escapedPath: string;
  rawQuery: string;
  contentType: string;
  body: Uint8Array;
};

export type SignResult = {
  canonicalText: string;
  bodySha256: string;
  signature: string;
  authHeader: string;
};

export function sign(input: SignInput): SignResult {
  const bodySha256 = createHash('sha256').update(input.body).digest('hex');
  const canonicalText = [
    input.kid,
    String(input.ts),
    input.nonce,
    input.method.toUpperCase(),
    input.escapedPath,
    input.rawQuery,
    bodySha256,
    input.contentType,
  ].join('\n');
  const signature = createHmac('sha256', Buffer.from(input.secretHex, 'hex'))
    .update(canonicalText)
    .digest('hex');
  return {
    canonicalText,
    bodySha256,
    signature,
    authHeader: `${input.kid}.${input.ts}.${input.nonce}.${signature}`,
  };
}
