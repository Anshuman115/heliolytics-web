import 'server-only';
import { randomBytes } from 'node:crypto';
import { readApiUrl, readWebApiKey } from '@/lib/auth/runtime_config.mjs';
import { AUTH_HEADER, CONTENT_SHA256_HEADER, sign } from './signing';

export const API_TIMEOUT_MS = 15_000;

export type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT';
  body?: Uint8Array;
  contentType?: string;
};

export type ApiResponse = {
  status: number;
  ok: boolean;
  json: unknown;
  retryAfterSec: number | null;
};

/** A safe API failure: status, machine code and bounded human text only. */
export class ApiError extends Error {
  readonly status: number;

  readonly code: string;

  readonly retryAfterSec: number | null;

  constructor(status: number, code: string, message: string, retryAfterSec: number | null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

const SAFE_STATUS: Record<number, string> = {
  400: 'The request was rejected',
  401: 'API authentication failed',
  403: 'The API refused this request',
  404: 'The API route was not found',
  405: 'The API method is not allowed',
  409: 'The API rejected a conflicting session',
  413: 'The upload was too large',
  422: 'The API rejected the payload',
  429: 'The API rate limit was reached',
  500: 'The API failed',
  503: 'The API is busy',
};

function readErrorBody(json: unknown): { code: string; message: string } | null {
  if (typeof json !== 'object' || json === null || !('error' in json)) return null;
  const error = json.error;
  if (typeof error !== 'object' || error === null) return null;
  if (!('code' in error) || !('message' in error)) return null;
  const code = error.code;
  const message = error.message;
  if (typeof code !== 'string' || typeof message !== 'string') return null;
  const safeCode = code.replace(/[^a-z0-9_]/gi, '').slice(0, 64);
  const safeMessage = message.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200);
  if (!safeCode || !safeMessage) return null;
  return { code: safeCode, message: safeMessage };
}

/**
 * Sign and send one request. The URL is built once and split for signing, so
 * the escaped path and raw query sent to fetch are exactly the signed bytes.
 */
export async function sendApiRequest(
  path: string,
  { method = 'GET', body = new Uint8Array(0), contentType = '' }: ApiRequestOptions = {},
): Promise<ApiResponse> {
  const key = readWebApiKey(process.env);
  const url = `${readApiUrl(process.env)}${path}`;
  const separator = path.indexOf('?');
  const signed = sign({
    kid: key.kid,
    secretHex: key.secretHex,
    ts: Math.floor(Date.now() / 1000),
    nonce: randomBytes(16).toString('hex'),
    method,
    escapedPath: separator === -1 ? path : path.slice(0, separator),
    rawQuery: separator === -1 ? '' : path.slice(separator + 1),
    contentType,
    body,
  });

  const headers: Record<string, string> = {
    [AUTH_HEADER]: signed.authHeader,
    [CONTENT_SHA256_HEADER]: signed.bodySha256,
  };
  if (method !== 'GET') headers['Content-Type'] = contentType;

  // fetch requires an ArrayBuffer-backed view; a Buffer may sit in a shared pool.
  const fetchBody =
    body.buffer instanceof ArrayBuffer
      ? new Uint8Array(body.buffer, body.byteOffset, body.byteLength)
      : new Uint8Array(body);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method,
      headers,
      cache: 'no-store',
      signal: controller.signal,
      body: method === 'GET' ? undefined : fetchBody,
    });
    const text = await response.text();
    let json: unknown = null;
    try {
      json = JSON.parse(text);
    } catch {
      // A non-JSON body is reported through the status alone.
    }
    const retryAfterSec = Number(response.headers.get('retry-after'));
    return {
      status: response.status,
      ok: response.ok,
      json,
      retryAfterSec: Number.isFinite(retryAfterSec) && retryAfterSec > 0 ? retryAfterSec : null,
    };
  } catch {
    if (controller.signal.aborted) {
      throw new ApiError(0, 'timeout', 'API request timed out', null);
    }
    throw new ApiError(0, 'network', 'Could not reach the API', null);
  } finally {
    clearTimeout(timer);
  }
}

export async function apiGet(path: string): Promise<unknown> {
  const response = await sendApiRequest(path);
  if (response.ok) return response.json;
  const parsed = readErrorBody(response.json);
  throw new ApiError(
    response.status,
    parsed?.code ?? `http_${response.status}`,
    parsed?.message ?? SAFE_STATUS[response.status] ?? `API request failed (${response.status})`,
    response.retryAfterSec,
  );
}
