/**
 * Floors: the app's default goal is 10. The dataset has no floors, so the day's
 * count is seeded from its dataset index; the same day gives the same value
 * under every anchor.
 */
import type { DemoDataset } from '@shared/lib/demo';
import { dayAt, dayIndex, seeded, strapOff } from '@shared/lib/views/day/helpers';
import type { ViewResult } from '@shared/lib/views/types';

export const FLOORS_GOAL = 10;

const SALT = 0x464c4f52;

export type FloorsDay = {
  total: number;
  goal: number;
  goalMet: boolean;
  percentOfGoal: number;
};

export function floorsView(dataset: DemoDataset, day: string): ViewResult<FloorsDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || strapOff(record)) return { status: 'no_data' };

  const total = 3 + Math.floor(seeded(index, SALT)() * 13);
  return {
    status: 'ok',
    value: {
      total,
      goal: FLOORS_GOAL,
      goalMet: total >= FLOORS_GOAL,
      percentOfGoal: Math.round((total * 100) / FLOORS_GOAL),
    },
  };
}
