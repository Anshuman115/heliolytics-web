/**
 * On your feet: walk, run, stand and sit minutes. The dataset has steps and
 * automatic Walk/Run movement, so walking time comes from the step count at a
 * 110 steps-per-minute cadence, running time from the detected runs, and the
 * standing share from a seeded draw. Sitting fills the rest of the 16-hour
 * waking window.
 */
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { clamp, dayAt, dayIndex, seeded, seededInt, strapOff } from '@shared/lib/views/day/helpers';

/** The backend marks a day with a sit of this length as a long sitting day. */
export const LONG_SIT_MIN = 60;
const WAKING_MIN = 960;
const WALK_STEPS_PER_MIN = 110;

const SALT = 0x46454554;

export type OnYourFeetDay = {
  runMin: number;
  walkMin: number;
  standMin: number;
  sitMin: number;
  onFeetMin: number;
  longestSitMin: number;
  longSit: boolean;
};

export function onYourFeetView(dataset: DemoDataset, day: string): ViewResult<OnYourFeetDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || record.steps === null || strapOff(record)) {
    return { status: 'no_data' };
  }

  const rng = seeded(index, SALT);
  const runMin = record.movement.reduce(
    (sum, movement) => sum + (movement.kind === 'Run' ? movement.durationMin : 0),
    0,
  );
  const walkMin = clamp(Math.round(record.steps / WALK_STEPS_PER_MIN), 0, 240);
  const standMin = 45 + seededInt(rng, 0, 120);
  const onFeetMin = runMin + walkMin + standMin;
  const sitMin = Math.max(0, WAKING_MIN - onFeetMin);
  const longestSitMin =
    sitMin === 0 ? 0 : Math.min(sitMin, Math.round(sitMin / 3) + seededInt(rng, 0, 30));

  return {
    status: 'ok',
    value: {
      runMin,
      walkMin,
      standMin,
      sitMin,
      onFeetMin,
      longestSitMin,
      longSit: longestSitMin >= LONG_SIT_MIN,
    },
  };
}
