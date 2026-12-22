/**
 * Wear: the day's worn, off and charging segments. The dataset has no wear
 * stream, so a seeded daily pattern fills the day; it depends only on the
 * dataset index, so the same day reads identically under every anchor. A
 * strap-off day has no wear evidence at all.
 */
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { FULL_WEAR_MIN, dayAt, dayIndex, seeded, seededInt, strapOff } from '@shared/lib/views/day/helpers';

export type WearState = 'worn' | 'charging' | 'off';

export type WearSegment = {
  /** `HH:mm`, or `24:00` at midnight. */
  start: string;
  end: string;
  state: WearState;
};

export type WearDay = {
  wornMin: number;
  offMin: number;
  chargingMin: number;
  partial: boolean;
  thresholdMin: number;
  segments: WearSegment[];
};

const SALT = 0x57454152;

function timeOf(minutes: number): string {
  if (minutes >= 1440) return '24:00';
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mins = String(minutes % 60).padStart(2, '0');
  return `${hours}:${mins}`;
}

function segment(start: number, end: number, state: WearState): WearSegment {
  return { start: timeOf(start), end: timeOf(end), state };
}

export function wearView(dataset: DemoDataset, day: string): ViewResult<WearDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || strapOff(record)) return { status: 'no_data' };

  const rng = seeded(index, SALT);
  const wake = 6 * 60 + 30 + seededInt(rng, 0, 59);
  const showerEnd = wake + 25 + seededInt(rng, 0, 24);
  const lunchStart = 12 * 60 + 30 + seededInt(rng, 0, 59);
  const lunchEnd = lunchStart + 45 + seededInt(rng, 0, 14);
  const bed = 22 * 60 + 30 + seededInt(rng, 0, 59);
  const midday: WearState = rng() < 0.5 ? 'charging' : 'off';

  const segments = [
    segment(0, wake, 'worn'),
    segment(wake, showerEnd, 'off'),
    segment(showerEnd, lunchStart, 'worn'),
    segment(lunchStart, lunchEnd, midday),
    segment(lunchEnd, bed, 'worn'),
    segment(bed, 1440, 'off'),
  ];

  let wornMin = 0;
  let offMin = 0;
  let chargingMin = 0;
  for (const entry of segments) {
    const minutes = Number(entry.end.slice(0, 2)) * 60 + Number(entry.end.slice(3, 5)) -
      (Number(entry.start.slice(0, 2)) * 60 + Number(entry.start.slice(3, 5)));
    if (entry.state === 'worn') wornMin += minutes;
    else if (entry.state === 'charging') chargingMin += minutes;
    else offMin += minutes;
  }

  return {
    status: 'ok',
    value: {
      wornMin,
      offMin,
      chargingMin,
      partial: wornMin < FULL_WEAR_MIN,
      thresholdMin: FULL_WEAR_MIN,
      segments,
    },
  };
}
