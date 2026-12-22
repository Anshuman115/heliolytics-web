/** Helpers over a run of days: one entry per calendar day, oldest first. */
import { diffDays } from '../dates';
import type { HealthDay } from '../health/types';

/** The entry for a day key, or undefined outside the run. */
export function dayAt<T extends { date: string }>(days: readonly T[], date: string): T | undefined {
  const first = days[0];
  if (!first) return undefined;
  const day = days[diffDays(date, first.date)];
  return day?.date === date ? day : undefined;
}

/**
 * The `length` days ending on `end`, oldest first. A day before the first one
 * is `undefined`, so callers can draw it as empty.
 */
export function windowDays<T extends { date: string }>(
  days: readonly T[],
  end: string,
  length: number,
): (T | undefined)[] {
  const first = days[0] ? diffDays(end, days[0].date) - length + 1 : -length;
  return Array.from({ length }, (_, offset) => {
    const index = first + offset;
    return index >= 0 ? days[index] : undefined;
  });
}

/** The days of the `length` days ending on `end` (days before the first one are dropped). */
export function rangeDays<T extends { date: string }>(days: readonly T[], end: string, length: number): T[] {
  return windowDays(days, end, length).filter((day): day is T => day !== undefined);
}

/** Mean of the known values, rounded to whole numbers; null when none are known. A zero is a known value. */
export function averageKnown(values: ReadonlyArray<number | null | undefined>): number | null {
  const known = values.filter((value): value is number => typeof value === 'number');
  if (known.length === 0) return null;
  return Math.round(known.reduce((sum, value) => sum + value, 0) / known.length);
}

export type OverviewAverages = {
  steps: number | null;
  readiness: number | null;
  sleepMinutes: number | null;
  stress: number | null;
};

/** Null-aware averages over a range. A day with no value is skipped, never counted as zero. */
export function overviewAverages(days: readonly HealthDay[]): OverviewAverages {
  return {
    steps: averageKnown(days.map((day) => day.steps)),
    readiness: averageKnown(days.map((day) => day.readiness.score)),
    sleepMinutes: averageKnown(days.map((day) => day.sleep.main?.asleep)),
    stress: averageKnown(days.map((day) => day.stress)),
  };
}
