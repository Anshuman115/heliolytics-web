/**
 * Distance: the day's steps read as metres at a 0.75 m stride. The dataset has
 * no route or strap distance split, so the step count is the only source.
 */
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex, strapOff } from '@shared/lib/views/day/helpers';

/** A walking stride of 0.75 m, the rate the app's strap distance averages. */
const STRIDE_M = 0.75;

export type DistanceDay = {
  totalM: number;
  /** Kilometres to one decimal, as the app formats distance. */
  km: number;
};

export function distanceView(dataset: DemoDataset, day: string): ViewResult<DistanceDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || record.steps === null || strapOff(record)) {
    return { status: 'no_data' };
  }

  const totalM = Math.round(record.steps * STRIDE_M);
  return { status: 'ok', value: { totalM, km: Math.round(totalM / 100) / 10 } };
}
