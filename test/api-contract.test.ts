import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSnapshot } from '../lib/api';
import { istRange } from '../lib/dates';

const RANGE = istRange(30, new Date('2026-10-19T00:00:00Z'));

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

/** Valid empty responses for every route, with per-route overrides keyed by path fragment. */
function stubRoutes(overrides: Record<string, unknown> = {}): string[] {
  const urls: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    urls.push(url);
    for (const [fragment, body] of Object.entries(overrides)) {
      if (url.includes(fragment)) return jsonResponse(body);
    }
    if (url.includes('/metrics/coverage')) {
      return jsonResponse({ hasData: false, lastIngestAt: null, dataThrough: null, types: {} });
    }
    if (url.includes('/api/activities')) return jsonResponse({ activities: [] });
    return jsonResponse({ days: [] });
  });
  return urls;
}

beforeEach(() => {
  vi.stubEnv('HELIOLYTICS_WEB_API_KEY', `web.${'ef'.repeat(32)}`);
  vi.stubEnv('API_INTERNAL_URL', 'http://127.0.0.1:8080');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('dashboard snapshot', () => {
  it('makes seven signed reads, six of them over the same IST range', async () => {
    const urls = stubRoutes();

    const { failures } = await loadSnapshot(RANGE);

    expect(failures).toEqual([]);
    expect(urls.map((url) => new URL(url).pathname).sort()).toEqual([
      '/api/activities',
      '/api/daily-metrics',
      '/api/metrics/coverage',
      '/api/metrics/hr',
      '/api/metrics/series',
      '/api/metrics/temperature',
      '/api/sleep',
    ]);
    const ranged = urls.filter((url) => !url.includes('/metrics/coverage'));
    expect(ranged).toHaveLength(6);
    for (const url of ranged) expect(url).toContain(`?from=${RANGE.from}&to=${RANGE.to}`);
  });

  it('expands compact days with the day key and metric intact', async () => {
    const day = { dayKey: '2026-10-18', startTime: '2026-10-18T18:30:00Z', offsets: [0, 60], values: [33.27, 33.31] };
    stubRoutes({
      '/api/metrics/temperature': { days: [day] },
      '/api/metrics/series': { days: [{ ...day, metric: 'hrv' }] },
    });

    const { snapshot } = await loadSnapshot(RANGE);

    expect(snapshot.temperature).toEqual([
      { dayKey: '2026-10-18', sampledAt: '2026-10-18T18:30:00.000Z', value: 33.27 },
      { dayKey: '2026-10-18', sampledAt: '2026-10-18T18:31:00.000Z', value: 33.31 },
    ]);
    expect(snapshot.series.map((sample) => sample.metric)).toEqual(['hrv', 'hrv']);
  });

  it('drops unusable points without overflowing the clock', async () => {
    stubRoutes({
      '/api/metrics/hr': {
        days: [
          { dayKey: '2026-10-17', startTime: 'invalid', offsets: [0], values: [60] },
          { dayKey: '2026-10-18', startTime: '2026-10-18T18:30:00Z', offsets: [1e20, 60], values: [60, 70] },
        ],
      },
    });

    const { snapshot } = await loadSnapshot(RANGE);

    expect(snapshot.heartRate).toEqual([
      { dayKey: '2026-10-18', sampledAt: '2026-10-18T18:31:00.000Z', value: 70 },
    ]);
  });

  it('reports a malformed read without hiding the others or inventing data', async () => {
    stubRoutes({
      '/api/sleep': [],
      '/api/daily-metrics': { days: {} },
      '/api/metrics/hr': {
        days: [{ dayKey: '2026-10-18', startTime: '2026-10-18T18:30:00Z', offsets: [0, 60, 120], values: [20, 30] }],
      },
      '/api/metrics/temperature': { days: [null] },
      '/metrics/coverage': { types: {} },
      '/api/activities': { activities: [{ kind: 'auto', dayKey: '2026-10-18' }] },
    });

    const { snapshot, failures } = await loadSnapshot(RANGE);

    expect(failures.map((failure) => failure.read)).toEqual(['days', 'sleep', 'temperature', 'heartRate', 'coverage']);
    for (const failure of failures) expect(failure.message).toMatch(/^contract error: /);
    expect(snapshot.days).toEqual([]);
    expect(snapshot.heartRate).toEqual([]);
    expect(snapshot.coverage).toBeNull();
    expect(snapshot.activities).toHaveLength(1);
  });
});
