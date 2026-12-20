import type { DemoDataset, DemoDay } from '../demo';
import { asleepMinutes } from '../views/day/helpers';
import { windowDays } from './days';

/** The recorded days of the `length` days ending on `end` (days before the first record are dropped). */
export function rangeDays(dataset: DemoDataset, end: string, length: number): DemoDay[] {
  return windowDays(dataset, end, length).filter((day): day is DemoDay => day !== undefined);
}

/** Mean of the known values, rounded to whole numbers; null when none are known. A zero is a known value. */
export function averageKnown(values: ReadonlyArray<number | null | undefined>): number | null {
  const known = values.filter((value): value is number => typeof value === 'number');
  if (known.length === 0) return null;
  return Math.round(known.reduce((sum, value) => sum + value, 0) / known.length);
}

/** Minutes asleep in the main session (stages without wake), or null without a session. */
export function minutesAsleep(day: DemoDay): number | null {
  const main = day.sleep.main;
  return main ? asleepMinutes(main) : null;
}

export type OverviewAverages = {
  steps: number | null;
  readiness: number | null;
  sleepMinutes: number | null;
  stress: number | null;
  /** Days in the range, and how many of them had a readiness score. */
  days: number;
  scoredDays: number;
};

/** Null-aware averages over a range. A day with no value is skipped, never counted as zero. */
export function overviewAverages(days: readonly DemoDay[]): OverviewAverages {
  return {
    steps: averageKnown(days.map((day) => day.steps)),
    readiness: averageKnown(days.map((day) => day.readiness.score)),
    sleepMinutes: averageKnown(days.map(minutesAsleep)),
    stress: averageKnown(days.map((day) => day.stress?.average)),
    days: days.length,
    scoredDays: days.filter((day) => day.readiness.score !== null).length,
  };
}
