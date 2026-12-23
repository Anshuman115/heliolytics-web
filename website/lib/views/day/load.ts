/**
 * The Day screen's training load: the day's TRIMP, the 30-day average beside
 * it and the app's big-day chip rule (above 1.5 times the average). The
 * average counts every known load in the window ending on the day.
 */
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex } from '@shared/lib/views/day/helpers';

const WINDOW_DAYS = 30;

export type LoadDay = {
  /** The day's own training load; null when it was not recorded. */
  trimp: number | null;
  /** Mean of the known loads in the 30 days ending on the day, rounded. */
  average: number | null;
  /** True when the day's load is above 1.5 times the average. */
  bigDay: boolean;
};

export function loadView(dataset: DemoDataset, day: string): ViewResult<LoadDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0) return { status: 'no_data' };

  const window = dataset.days.slice(Math.max(0, index - WINDOW_DAYS + 1), index + 1);
  const known = window.flatMap((entry) => (entry.trimp === null ? [] : [entry.trimp]));
  const average = known.length === 0 ? null : Math.round(known.reduce((sum, value) => sum + value, 0) / known.length);
  const trimp = record.trimp;
  return {
    status: 'ok',
    value: {
      trimp,
      average,
      bigDay: trimp !== null && average !== null && trimp > average * 1.5,
    },
  };
}
