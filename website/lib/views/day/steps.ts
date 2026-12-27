/**
 * Steps: the day's total against the app's goal and the usual count by now.
 * The dataset carries the daily total only, so "usual by now" is the median of
 * the previous 30 recorded days rather than an hour-by-hour median.
 */
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex, median, precedingDays, strapOff } from '@shared/lib/views/day/helpers';

export const STEP_GOAL = 8000;

export type StepsDay = {
  total: number;
  goal: number;
  percentOfGoal: number;
  goalMet: boolean;
  /** The median of the previous 30 recorded days; null without history. */
  usualByNow: number | null;
  aheadOfUsual: boolean;
};

export function stepsView(dataset: DemoDataset, day: string): ViewResult<StepsDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || record.steps === null || strapOff(record)) {
    return { status: 'no_data' };
  }

  const total = record.steps;
  const rounded = Math.round((total * 100) / STEP_GOAL);
  const history: number[] = [];
  for (const previous of precedingDays(dataset, index, 30)) {
    if (previous.steps !== null) history.push(previous.steps);
  }
  const usualByNow = history.length === 0 ? null : Math.round(median(history));

  return {
    status: 'ok',
    value: {
      total,
      goal: STEP_GOAL,
      percentOfGoal: total < STEP_GOAL ? Math.min(99, rounded) : rounded,
      goalMet: total >= STEP_GOAL,
      usualByNow,
      aheadOfUsual: usualByNow !== null && total >= usualByNow,
    },
  };
}
