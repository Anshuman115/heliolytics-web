/**
 * Active minutes: moderate and vigorous minutes for the day and the rolling
 * seven-day total against the app's weekly aim of 150. Workout minutes and
 * automatic Walk/Run minutes are classified by heart rate.
 */
import type { DemoDataset, DemoDay } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex, strapOff } from '@shared/lib/views/day/helpers';

export const ACTIVE_MINUTES_AIM = 150;
const VIGOROUS_HR = 140;
const WINDOW_DAYS = 7;

export type ActiveMinutesDaySplit = {
  date: string;
  moderate: number;
  vigorous: number;
};

export type ActiveMinutesDay = {
  moderate: number;
  vigorous: number;
  total: number;
  total7: number;
  aim: number;
  aimMet: boolean;
  /** Minutes still needed for the aim; null once it is met. */
  remaining: number | null;
  days7: ActiveMinutesDaySplit[];
};

type Split = { moderate: number; vigorous: number };

function splitOfDay(day: DemoDay): Split | null {
  if (day.steps === null) return null;
  let moderate = 0;
  let vigorous = 0;
  for (const workout of day.workouts) {
    if (workout.hr.avg >= VIGOROUS_HR) vigorous += workout.durationMin;
    else moderate += workout.durationMin;
  }
  for (const movement of day.movement) {
    if (movement.kind === 'Run') vigorous += movement.durationMin;
    else moderate += movement.durationMin;
  }
  return { moderate, vigorous };
}

export function activeMinutesView(dataset: DemoDataset, day: string): ViewResult<ActiveMinutesDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || strapOff(record)) return { status: 'no_data' };
  if (index + 1 < WINDOW_DAYS) {
    return { status: 'insufficient', needed: WINDOW_DAYS, have: index + 1 };
  }

  const window = dataset.days.slice(index - WINDOW_DAYS + 1, index + 1);
  const days7: ActiveMinutesDaySplit[] = [];
  for (const entry of window) {
    const split = splitOfDay(entry);
    if (!split) return { status: 'no_data' };
    days7.push({ date: entry.date, ...split });
  }

  const current = splitOfDay(record);
  if (!current) return { status: 'no_data' };
  const total7 = days7.reduce((sum, entry) => sum + entry.moderate + entry.vigorous, 0);
  const aimMet = total7 >= ACTIVE_MINUTES_AIM;

  return {
    status: 'ok',
    value: {
      moderate: current.moderate,
      vigorous: current.vigorous,
      total: current.moderate + current.vigorous,
      total7,
      aim: ACTIVE_MINUTES_AIM,
      aimMet,
      remaining: aimMet ? null : ACTIVE_MINUTES_AIM - total7,
      days7,
    },
  };
}
