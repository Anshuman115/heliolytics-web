import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_TIMEOUT_MS, ApiError, apiGet } from '../lib/api/client';
import { sign } from '../lib/api/signing';

const API_KEY = `web.${'cd'.repeat(32)}`;
const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

function stubFetch(respond: (url: string, init: RequestInit) => Promise<Response>) {
  const fetchMock = vi.fn(respond);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.stubEnv('HELIOLYTICS_WEB_API_KEY', API_KEY);
  vi.stubEnv('API_INTERNAL_URL', 'http://127.0.0.1:8080');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function failure(path: string): Promise<ApiError> {
  const error = await apiGet(path).catch((caught: unknown) => caught);
  if (!(error instanceof ApiError)) throw new Error('expected an ApiError');
  return error;
}

describe('signed transport', () => {
  it('signs exactly the URL it fetches, with no bearer token', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(200, { days: [] }));

    const body = await apiGet('/api/daily-metrics?from=2026-09-20&to=2026-10-19');

    expect(body).toEqual({ days: [] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:8080/api/daily-metrics?from=2026-09-20&to=2026-10-19');
    const headers = new Headers(init.headers);
    const [kid, ts, nonce, signature] = headers.get('X-Heliolytics-Auth')!.split('.');
    expect(kid).toBe('web');
    expect(nonce).toMatch(/^[0-9a-f]{32}$/);
    const expected = sign({
      kid,
      secretHex: API_KEY.slice('web.'.length),
      ts: Number(ts),
      nonce,
      method: 'GET',
      escapedPath: '/api/daily-metrics',
      rawQuery: 'from=2026-09-20&to=2026-10-19',
      contentType: '',
      body: new Uint8Array(0),
    });
    expect(signature).toBe(expected.signature);
    expect(headers.get('X-Heliolytics-Content-SHA256')).toBe(EMPTY_SHA256);
    expect(headers.get('X-Heliolytics-Token')).toBeNull();
    expect(headers.get('Content-Type')).toBeNull();
    expect(init.body).toBeUndefined();
    expect(init.cache).toBe('no-store');
    expect(init.method).toBe('GET');
  });

  it('uses a fresh nonce for every request', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(200, {}));

    await apiGet('/api/sleep');
    await apiGet('/api/sleep');

    const nonces = fetchMock.mock.calls.map(([, init]) =>
      new Headers(init.headers).get('X-Heliolytics-Auth')!.split('.')[2],
    );
    expect(nonces[0]).not.toBe(nonces[1]);
  });

  it('clears its timeout once the response arrives', async () => {
    vi.useFakeTimers();
    stubFetch(async () => jsonResponse(200, {}));

    await apiGet('/api/sleep');

    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps 429 metadata without retrying', async () => {
    const fetchMock = stubFetch(async () =>
      jsonResponse(429, { error: { code: 'rate_limited', message: 'Too many requests' } }, { 'retry-after': '7' }),
    );

    const error = await failure('/api/sleep');

    expect(error).toMatchObject({ status: 429, code: 'rate_limited', message: 'Too many requests', retryAfterSec: 7 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports a 401 without retrying or leaking key material', async () => {
    const fetchMock = stubFetch(async () =>
      jsonResponse(401, { error: { code: 'unauthorized', message: 'Bad signature' } }),
    );

    const error = await failure('/api/sleep');

    expect(error).toMatchObject({ status: 401, code: 'unauthorized', message: 'Bad signature' });
    expect(error.message).not.toContain(API_KEY);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('replaces an unparseable body with a bounded message', async () => {
    stubFetch(async () => new Response('<html><body>stack trace and secret material</body></html>', { status: 500 }));

    const error = await failure('/api/sleep');

    expect(error).toMatchObject({ status: 500, code: 'http_500', message: 'The API failed' });
  });

  it('aborts a stalled request after the timeout', async () => {
    vi.useFakeTimers();
    stubFetch(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );

    const pending = failure('/health');
    await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS);

    expect(await pending).toMatchObject({ code: 'timeout', message: 'API request timed out' });
  });

  it('refuses to sign without a valid web key', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(200, {}));
    vi.stubEnv('HELIOLYTICS_WEB_API_KEY', `phone.${'cd'.repeat(32)}`);

    await expect(apiGet('/health')).rejects.toThrow(/kid must be web/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
