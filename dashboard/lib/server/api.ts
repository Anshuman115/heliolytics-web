/** The owner's server, called straight from the browser. */
import { deviceName } from './device-name';
import type { Session } from './session';

export type ServerErrorKind =
  | 'unreachable'
  | 'blocked'
  | 'not-heliolytics'
  | 'unknown-version'
  | 'wrong-password'
  | 'limited'
  | 'not-set-up'
  | 'busy'
  | 'ended'
  | 'failed';

export class ServerError extends Error {
  constructor(
    readonly kind: ServerErrorKind,
    /** Seconds to wait, for `limited`. */
    readonly retryAfter: number | null = null,
  ) {
    super(kind);
  }
}

export type Coverage = {
  hasData: boolean;
  lastIngestAt: string | null;
  dataThrough: string | null;
  types: Record<string, string | null>;
};

const API_VERSION = 1;
const TIMEOUT_MS = 15_000;
// A redirect could carry the password or the token somewhere else.
const SEND = { credentials: 'omit', cache: 'no-store', redirect: 'error' } as const;

const LOGIN_ERRORS: Record<string, ServerErrorKind> = {
  wrong_password: 'wrong-password',
  rate_limited: 'limited',
  not_set_up: 'not-set-up',
  server_busy: 'busy',
};

/** Aborts with `signal` or after the time limit. `AbortSignal.any` would leave out older browsers. */
function within(signal?: AbortSignal): AbortSignal {
  const either = new AbortController();
  const abort = () => either.abort();
  AbortSignal.timeout(TIMEOUT_MS).addEventListener('abort', abort);
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) abort();
  return either.signal;
}

async function send(url: string, init: RequestInit, signal?: AbortSignal): Promise<Response> {
  try {
    return await fetch(url, { ...SEND, ...init, signal: within(signal) });
  } catch {
    signal?.throwIfAborted();
    throw new ServerError('unreachable');
  }
}

/** Resolves only if a Heliolytics server this dashboard understands answers at `url`. */
export async function checkServer(url: string, signal: AbortSignal): Promise<void> {
  const limited = within(signal);
  const get = (init?: RequestInit) => fetch(`${url}/version`, { ...SEND, ...init, signal: limited });

  let response: Response;
  try {
    response = await get();
  } catch {
    // The browser does not say why a cross-origin request failed. An opaque one that gets
    // through shows that something answers. It has to follow redirects, or it always fails.
    const answers = await get({ mode: 'no-cors', redirect: 'follow' }).then(
      () => true,
      () => false,
    );
    signal.throwIfAborted();
    throw new ServerError(answers ? 'blocked' : 'unreachable');
  }

  const version = response.ok ? await response.json().catch(() => null) : null;
  signal.throwIfAborted();
  if (version?.product !== 'heliolytics') throw new ServerError('not-heliolytics');
  if (version.apiVersion !== API_VERSION) throw new ServerError('unknown-version');
}

export async function signIn(url: string, password: string): Promise<Session> {
  const response = await send(`${url}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password, deviceName: deviceName(navigator.userAgent), client: 'dashboard' }),
  });
  const body = await response.json().catch(() => null);
  if (response.ok && body) return { url, serverId: body.serverId, token: body.token };
  const retryAfter = Number(response.headers.get('Retry-After')) || null;
  throw new ServerError(LOGIN_ERRORS[body?.error?.code] ?? 'failed', retryAfter);
}

/** Cancels the sign-in on the server. A token the server no longer knows counts as cancelled. */
export async function signOut({ url, token }: Session): Promise<void> {
  const headers = { Authorization: `Bearer ${token}` };
  const response = await send(`${url}/api/auth/logout`, { method: 'POST', headers, keepalive: true });
  if (!response.ok && response.status !== 401) throw new ServerError('failed');
}

export async function readServer<T>({ url, token }: Session, path: string, signal: AbortSignal): Promise<T> {
  const response = await send(`${url}${path}`, { headers: { Authorization: `Bearer ${token}` } }, signal);
  if (response.status === 401) throw new ServerError('ended');
  if (response.status === 429) throw new ServerError('limited', Number(response.headers.get('Retry-After')) || 30);
  if (!response.ok) throw new ServerError('failed');
  return response.json().catch(() => {
    signal.throwIfAborted();
    throw new ServerError('failed');
  });
}
