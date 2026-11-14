import type {
  DayMetric,
  ReadinessBand,
  Sample,
  SeriesMetric,
  SeriesSample,
  Snapshot,
  SleepDay,
} from '@/lib/api/types';

/** Days requested by one dashboard snapshot, matching the API default window. */
export const SNAPSHOT_DAYS = 30;

/** Ranges the dashboard can show without another API call. */
export const DASHBOARD_RANGES = [7, SNAPSHOT_DAYS] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

/** The server stores a daily or nightly SpO2 average only from this many valid samples. */
export const SPO2_MIN_SAMPLES = 3;

export type DashboardView = {
  /** Selectable days, ascending: daily rows, sleep days and activities, so a nap-only or activity-only date stays reachable. */
  dayKeys: string[];
  selectedKey: string | null;
  day: DayMetric | undefined;
  sleepDay: SleepDay | undefined;
  dayHr: Sample[];
  days: Snapshot['days'];
  activities: Snapshot['activities'];
  series: Snapshot['series'];
  temperature: Snapshot['temperature'];
};

/**
 * The visible slice of one snapshot. A requested day outside the range moves to
 * the latest visible day; another day's data is never substituted for it.
 */
export function selectDashboardView(
  snapshot: Snapshot,
  range: DashboardRange,
  requestedDay: string | null,
): DashboardView {
  const allKeys = new Set([
    ...snapshot.days.map((item) => item.dayKey),
    ...snapshot.sleep.map((item) => item.dayKey),
    ...snapshot.activities.map((item) => item.dayKey),
  ]);
  const dayKeys = Array.from(allKeys).sort().slice(-range);
  const selectedKey =
    requestedDay !== null && dayKeys.includes(requestedDay) ? requestedDay : (dayKeys.at(-1) ?? null);
  const firstKey = dayKeys[0] ?? '';
  const visible = <T extends { dayKey: string }>(items: T[]) => items.filter((item) => item.dayKey >= firstKey);

  return {
    dayKeys,
    selectedKey,
    day: snapshot.days.find((item) => item.dayKey === selectedKey),
    sleepDay: snapshot.sleep.find((item) => item.dayKey === selectedKey),
    dayHr: snapshot.heartRate.filter((item) => item.dayKey === selectedKey),
    days: visible(snapshot.days),
    activities: visible(snapshot.activities),
    series: visible(snapshot.series),
    temperature: visible(snapshot.temperature),
  };
}

export type StepTotal = { total: number; knownDays: number; partial: boolean };

export function knownStepTotal(days: DayMetric[]): StepTotal {
  let total = 0;
  let knownDays = 0;
  for (const day of days) {
    if (day.steps === null) continue;
    total += day.steps;
    knownDays += 1;
  }
  return { total, knownDays, partial: knownDays < days.length };
}

export function averageKnown(values: (number | null)[]): number | null {
  const known = values.filter((value): value is number => value !== null);
  return known.length === 0 ? null : known.reduce((sum, value) => sum + value, 0) / known.length;
}

export type DailySeriesMean = {
  dayKey: string;
  metric: SeriesMetric;
  value: number;
  count: number;
};

export function dailySeriesMeans(samples: SeriesSample[]): DailySeriesMean[] {
  const buckets = new Map<string, DailySeriesMean>();
  for (const sample of samples) {
    if (!Number.isFinite(sample.value)) continue;
    const bucketKey = `${sample.dayKey}|${sample.metric}`;
    const bucket = buckets.get(bucketKey);
    if (bucket) {
      bucket.value += sample.value;
      bucket.count += 1;
    } else {
      buckets.set(bucketKey, { dayKey: sample.dayKey, metric: sample.metric, value: sample.value, count: 1 });
    }
  }
  return Array.from(buckets.values(), (bucket) => ({ ...bucket, value: bucket.value / bucket.count })).sort(
    (a, b) => a.dayKey.localeCompare(b.dayKey) || a.metric.localeCompare(b.metric),
  );
}

export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return 'n/a';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours}h ${rest}m` : `${rest}m`;
}

export function formatNumber(
  value: number | null | undefined,
  maximumFractionDigits: number,
): string | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(value);
}

/** The band is a stored server value; the browser never derives it from the score. */
export const READINESS_BANDS: Record<ReadinessBand, { label: string; color: string }> = {
  good: { label: 'Good', color: '#00e6a3' },
  fair: { label: 'Fair', color: '#ffd400' },
  low: { label: 'Low', color: '#ff003c' },
};
