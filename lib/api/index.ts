import 'server-only';
import type { IstRange } from '@/lib/dates';
import { apiGet } from './client';
import type {
  Activity,
  CompactDay,
  Coverage,
  DayMetric,
  Sample,
  SeriesDay,
  SleepDay,
  Snapshot,
} from './types';

/** A response that does not match the documented wire contract. */
class ContractError extends Error {
  constructor(message: string) {
    super(`contract error: ${message}`);
    this.name = 'ContractError';
  }
}

const MAX_TIME_MS = 8_640_000_000_000_000;
const COVERAGE_PATH = '/api/metrics/coverage';
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function readObject(path: string, body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new ContractError(`${path} response is not an object`);
  }
  return body as Record<string, unknown>;
}

function expandCompactDay(day: CompactDay): Sample[] {
  if (!Array.isArray(day.offsets) || !Array.isArray(day.values)) {
    throw new ContractError(`${day.dayKey} is not a compact day`);
  }
  if (day.offsets.length !== day.values.length) {
    throw new ContractError(
      `${day.dayKey} has ${day.offsets.length} offsets and ${day.values.length} values`,
    );
  }
  const start = new Date(day.startTime).getTime();
  if (!Number.isFinite(start)) return [];

  const samples: Sample[] = [];
  day.offsets.forEach((offset, index) => {
    const sampleTime = start + offset * 1000;
    const value = day.values[index];
    if (!Number.isFinite(sampleTime) || Math.abs(sampleTime) > MAX_TIME_MS) return;
    if (!Number.isFinite(value)) return;
    samples.push({ dayKey: day.dayKey, sampledAt: new Date(sampleTime).toISOString(), value });
  });
  return samples;
}

function readCoverage(body: unknown): Coverage {
  const coverage = readObject(COVERAGE_PATH, body);
  if (typeof coverage.hasData !== 'boolean') {
    throw new ContractError('coverage response is missing hasData');
  }
  const types = coverage.types;
  if (typeof types !== 'object' || types === null || Array.isArray(types)) {
    throw new ContractError('coverage response is missing types');
  }
  return {
    hasData: coverage.hasData,
    lastIngestAt: typeof coverage.lastIngestAt === 'string' ? coverage.lastIngestAt : null,
    dataThrough: typeof coverage.dataThrough === 'string' ? coverage.dataThrough : null,
    types: Object.fromEntries(
      Object.entries(types).map(([code, value]) => [code, typeof value === 'string' ? value : null]),
    ),
  };
}

type Read<T> = { label: string; empty: T; load(range: IstRange): Promise<T> };

function rangedList<Row, T>(
  label: string,
  path: string,
  field: string,
  decode: (rows: Row[]) => T[],
): Read<T[]> {
  return {
    label,
    empty: [],
    async load(range) {
      const body = readObject(path, await apiGet(`${path}?from=${range.from}&to=${range.to}`));
      const rows = body[field];
      if (!Array.isArray(rows)) {
        throw new ContractError(`${path} response field ${field} is not a list`);
      }
      rows.forEach((row: unknown, index) => {
        const dayKey = typeof row === 'object' && row !== null && 'dayKey' in row ? row.dayKey : undefined;
        if (typeof dayKey !== 'string' || !DAY_KEY_PATTERN.test(dayKey)) {
          throw new ContractError(`${path} row ${index} has no valid dayKey`);
        }
      });
      return decode(rows);
    },
  };
}

const READS: { [K in keyof Snapshot]: Read<Snapshot[K]> } = {
  days: rangedList('Days', '/api/daily-metrics', 'days', (rows: DayMetric[]) => rows),
  sleep: rangedList('Sleep', '/api/sleep', 'days', (rows: SleepDay[]) => rows),
  activities: rangedList('Activities', '/api/activities', 'activities', (rows: Activity[]) => rows),
  temperature: rangedList('Temperature', '/api/metrics/temperature', 'days', (rows: CompactDay[]) =>
    rows.flatMap(expandCompactDay),
  ),
  series: rangedList('Series', '/api/metrics/series', 'days', (rows: SeriesDay[]) =>
    rows.flatMap((day) => expandCompactDay(day).map((sample) => ({ ...sample, metric: day.metric }))),
  ),
  heartRate: rangedList('Heart rate', '/api/metrics/hr', 'days', (rows: CompactDay[]) =>
    rows.flatMap(expandCompactDay),
  ),
  coverage: {
    label: 'Coverage',
    empty: null,
    load: async () => readCoverage(await apiGet(COVERAGE_PATH)),
  },
};

export type ReadName = keyof Snapshot;

export type ReadFailure = { read: ReadName; label: string; message: string };

/**
 * One dashboard snapshot: every read runs in parallel, and a failed read keeps
 * its empty value and is reported instead of hiding the others.
 */
export async function loadSnapshot(
  range: IstRange,
): Promise<{ snapshot: Snapshot; failures: ReadFailure[] }> {
  const names = Object.keys(READS) as ReadName[];
  const results = await Promise.allSettled(names.map((name) => READS[name].load(range)));
  const snapshot: Record<string, unknown> = {};
  const failures: ReadFailure[] = [];
  results.forEach((result, index) => {
    const name = names[index];
    const read = READS[name];
    if (result.status === 'fulfilled') {
      snapshot[name] = result.value;
      return;
    }
    snapshot[name] = read.empty;
    failures.push({
      read: name,
      label: read.label,
      message: result.reason instanceof Error ? result.reason.message : 'request failed',
    });
  });
  return { snapshot: snapshot as Snapshot, failures };
}
