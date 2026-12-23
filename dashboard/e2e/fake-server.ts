/** An owner's server, faked at the network: the rules of the real one, with switches for its failures. */
import type { Route } from '@playwright/test';
import type { ActivityJson, DayJson, NightJson, series } from './fake-data';
import { FAKE_HOST, test as base } from './fixtures';

export const SERVER = `https://${FAKE_HOST}`;
const URLS = new RegExp(`^https://([a-z0-9-]+\\.)*${FAKE_HOST.replaceAll('.', '\\.')}/`);

export type Recorded = { method: string; path: string; query: string; headers: Record<string, string>; body: string | null };
export type Answer = { status?: number; json?: unknown; body?: string; contentType?: string; headers?: Record<string, string> };

/** An error response as the server writes it. */
export const refusal = (status: number, code: string, headers?: Record<string, string>): Answer => ({
  status,
  json: { error: { code, message: code } },
  headers,
});

export class FakeServer {
  readonly password = 'correct horse';
  readonly requests: Recorded[] = [];
  readonly tokens = new Set<string>();
  /** 01:30 and 00:30 IST on 22 December. */
  coverage = {
    hasData: true,
    lastIngestAt: '2026-12-21T20:00:00Z' as string | null,
    dataThrough: '2026-12-21T19:00:00Z' as string | null,
    types: { '0x01': '2026-12-21T19:00:00Z', '0x02': '2026-12-20T19:00:00Z', '0x03': null } as Record<string, string | null>,
    cursors: {},
  };
  days: DayJson[] = [];
  nights: NightJson[] = [];
  activities: ActivityJson[] = [];
  heartRate: ReturnType<typeof series>[] = [];
  temperature: ReturnType<typeof series>[] = [];

  private issued = 0;
  private readonly answers = new Map<string, Answer>();
  private readonly gates = new Map<string, Promise<void>>();
  private readonly dead = new Set<string>();

  /**
   * Answers a path with something else than the real rules; without `answer`, the rules again.
   * Here and in `hold`, a path with its query means that one read only.
   */
  answer(path: string, answer?: Answer) {
    if (answer) this.answers.set(path, answer);
    else this.answers.delete(path);
  }

  /** Keeps a path's requests waiting until the returned function is called. */
  hold(path: string): () => void {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.gates.set(path, promise);
    return () => {
      this.gates.delete(path);
      resolve();
    };
  }

  /** Stops answering one path, or all of them. */
  takeDown(path = '*') {
    this.dead.add(path);
  }

  bringUp() {
    this.dead.clear();
  }

  sent(path: string): Recorded[] {
    return this.requests.filter((request) => request.path === path);
  }

  issueToken(): string {
    const token = `token-${++this.issued}`;
    this.tokens.add(token);
    return token;
  }

  async handle(route: Route) {
    const request = route.request();
    const { pathname, search, searchParams } = new URL(request.url());
    const headers = await request.allHeaders();
    const body = request.postData();
    this.requests.push({ method: request.method(), path: pathname, query: search, headers, body });
    await (this.gates.get(pathname + search) ?? this.gates.get(pathname));
    if (this.dead.has('*') || this.dead.has(pathname)) return route.abort();
    const answer =
      this.answers.get(pathname + search) ??
      this.answers.get(pathname) ??
      this.rules(pathname, searchParams, headers.authorization, body);
    // Playwright answers preflights itself, and adds an allow-origin header when a response has none.
    await route.fulfill({
      ...answer,
      headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'Retry-After', ...answer.headers },
    });
  }

  private rules(path: string, query: URLSearchParams, authorization: string | undefined, body: string | null): Answer {
    if (path === '/version') {
      return { json: { product: 'heliolytics', version: '1.1.0', apiVersion: 1, commit: null, builtAt: null } };
    }
    if (path === '/api/auth/login') return this.login(JSON.parse(body!));
    const token = authorization?.replace('Bearer ', '');
    if (!token || !this.tokens.has(token)) return refusal(401, 'unauthorized');
    if (path === '/api/auth/logout') {
      this.tokens.delete(token);
      return { status: 204 };
    }
    if (path === '/api/metrics/coverage') return { json: this.coverage };

    const from = query.get('from') ?? '';
    const to = query.get('to') ?? '';
    const within = <T extends { dayKey: string }>(rows: T[]) =>
      rows.filter((row) => row.dayKey >= from && row.dayKey <= to).sort((a, b) => a.dayKey.localeCompare(b.dayKey));
    const lists: Record<string, () => unknown> = {
      '/api/daily-metrics': () => ({ days: within(this.days) }),
      '/api/sleep': () => ({ days: within(this.nights) }),
      '/api/activities': () => ({ activities: within(this.activities) }),
      '/api/metrics/hr': () => ({ metric: 'hr', unit: 'bpm', days: within(this.heartRate) }),
      '/api/metrics/temperature': () => ({ metric: 'temperature', unit: 'C', days: within(this.temperature) }),
    };
    if (!lists[path]) return refusal(404, 'not_found');
    if (!from || !to) return refusal(400, 'invalid_date');
    if (from > to) return refusal(400, 'invalid_range');
    const longest = path.startsWith('/api/metrics/') ? 31 : 366;
    if ((Date.parse(to) - Date.parse(from)) / 86_400_000 >= longest) return refusal(400, 'range_too_large');
    return { json: lists[path]() };
  }

  private login(body: Record<string, string>): Answer {
    if (Object.keys(body).sort().join() !== 'client,deviceName,password') return refusal(400, 'invalid_body');
    if (body.password !== this.password) return refusal(401, 'wrong_password');
    return { json: { token: this.issueToken(), serverId: 'server-1' } };
  }
}

export const test = base.extend<{ server: FakeServer }>({
  // Every test gets it, so that none reaches for the real network.
  server: [
    async ({ context }, use) => {
      const server = new FakeServer();
      await context.route(URLS, (route) => server.handle(route));
      await use(server);
    },
    { auto: true },
  ],
});
