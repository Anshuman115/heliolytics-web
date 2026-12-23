/**
 * The Recovery screen's 30-day baseline: the mean of the scored readiness
 * scores over the 30 nights before the selected day, excluding the day
 * itself, with the count of nights that built it. The backend builds the same
 * window, so the card and its "N nights scored" line agree.
 */
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex, precedingDays } from '@shared/lib/views/day/helpers';

export const BASELINE_NIGHTS = 30;

export type RecoveryBaseline = {
  /** Mean of the scored nights, rounded; null when none were scored. */
  average: number | null;
  /** Nights with a score in the window. */
  nightsScored: number;
  /** Days in the window; fewer near the start of the dataset. */
  windowNights: number;
};

export function recoveryBaselineView(dataset: DemoDataset, day: string): ViewResult<RecoveryBaseline> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0) return { status: 'no_data' };

  const previous = precedingDays(dataset, index, BASELINE_NIGHTS);
  const scores = previous.flatMap((entry) =>
    entry.readiness.status === 'scored' && entry.readiness.score !== null ? [entry.readiness.score] : [],
  );
  return {
    status: 'ok',
    value: {
      average: scores.length === 0 ? null : Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length),
      nightsScored: scores.length,
      windowNights: previous.length,
    },
  };
}
