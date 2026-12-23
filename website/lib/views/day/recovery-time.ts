/**
 * Recovery time: the newest workout's recovery window. The dataset has no
 * strap workout effect, so the window scales with the workout's minutes and
 * its average heart rate. The demo's "now" is the anchor morning at 07:30 IST,
 * which keeps the view clock-free and identical before and after a sync.
 */
import { diffDays, isoAt } from '@shared/lib/demo';
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex, minuteOfIso, strapOff } from '@shared/lib/views/day/helpers';

const DEMO_NOW_MIN = 7 * 60 + 30;
const VIGOROUS_HR = 150;
const MODERATE_HR = 130;

export type RecoveryTimeDay = {
  hoursLeft: number | null;
  readyAt: string | null;
  workoutId: string | null;
  recovered: boolean | null;
  windowHours: number | null;
};

export function recoveryTimeView(dataset: DemoDataset, day: string): ViewResult<RecoveryTimeDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || strapOff(record)) return { status: 'no_data' };

  let newest = record.workouts[0] ?? null;
  for (const workout of record.workouts) {
    if (newest === null || workout.start > newest.start) newest = workout;
  }
  if (newest === null) {
    return {
      status: 'ok',
      value: {
        hoursLeft: null,
        readyAt: null,
        workoutId: null,
        recovered: null,
        windowHours: null,
      },
    };
  }

  const intensity = newest.hr.avg >= VIGOROUS_HR ? 3 : newest.hr.avg >= MODERATE_HR ? 2 : 1;
  const recoveryMin = newest.durationMin * intensity;
  const readyMin = minuteOfIso(newest.start) + newest.durationMin + recoveryMin;
  const readyAt = isoAt(day, readyMin);
  const windowHours = Math.ceil(recoveryMin / 60);

  const readyFromNow = diffDays(day, dataset.anchor) * 1440 + readyMin - DEMO_NOW_MIN;
  const recovered = readyFromNow <= 0;
  const hoursLeft = recovered ? 0 : Math.ceil(readyFromNow / 60);

  return {
    status: 'ok',
    value: {
      hoursLeft,
      readyAt,
      workoutId: newest.id,
      recovered,
      windowHours,
    },
  };
}
