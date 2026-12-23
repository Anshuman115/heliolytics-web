/**
 * Stress: the day's average, its zone minutes and the 48 half-hour bars the
 * phone draws. The dataset carries the average and the zone minutes; the bars
 * are a deterministic reconstruction that keeps each half hour inside its
 * zone and lands on the day's average where the zones allow it.
 */
import { isoAt } from '@shared/lib/demo';
import type { DemoDataset, StressZones } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex, seeded, strapOff } from '@shared/lib/views/day/helpers';

export type StressZoneMinutes = StressZones;

/** One half hour of the local day; `value` is null outside the waking window. */
export type StressHalfHour = {
  /** 0 is 00:00 and 47 is 23:30. */
  slot: number;
  at: string;
  value: number | null;
};

export type StressDay = {
  average: number;
  zones: StressZoneMinutes;
  /** Minutes the zones cover: 960 across the waking window. */
  minutesCounted: number;
  halfHours: StressHalfHour[];
  /** The 24 hourly means of the half hours; an hour with no reading is null. */
  hours: (number | null)[];
  /** The last hour with a reading, 0-23; null when the day has none. */
  latestHour: number | null;
};

const SALT = 0x53545253;
const SLOTS = 48;
/** The dataset's waking window: 06:00 to 22:00, 32 half hours, 960 minutes. */
const WAKING_FIRST_SLOT = 12;
const WAKING_LAST_SLOT = 43;
const SLOT_MINUTES = 30;
const WAKING_SLOTS = WAKING_LAST_SLOT - WAKING_FIRST_SLOT + 1;

/** Strap stress is 0-100; low < 40, medium 40-<80, high >= 80. */
type StressBand = 'low' | 'medium' | 'high';

const BAND_RANGE: Record<StressBand, readonly [number, number]> = {
  low: [8, 38],
  medium: [42, 78],
  high: [82, 99],
};

function bandOrder(zones: StressZones, index: number): StressBand[] {
  let low = Math.round(zones.low / SLOT_MINUTES);
  let high = Math.round(zones.high / SLOT_MINUTES);
  // Both edges may round up together; the waking window is the fixed budget.
  if (low + high > WAKING_SLOTS) {
    if (low >= high) low -= 1;
    else high -= 1;
  }
  const medium = WAKING_SLOTS - low - high;
  const bands: StressBand[] = [];
  for (let count = 0; count < low; count += 1) bands.push('low');
  for (let count = 0; count < medium; count += 1) bands.push('medium');
  for (let count = 0; count < high; count += 1) bands.push('high');

  const rng = seeded(index, SALT);
  for (let position = bands.length - 1; position > 0; position -= 1) {
    const swap = Math.floor(rng() * (position + 1));
    const held = bands[position];
    bands[position] = bands[swap] as StressBand;
    bands[swap] = held as StressBand;
  }
  return bands;
}

/** Nudge the bars towards the day's own average without leaving their zones. */
function fitAverage(values: number[], bands: StressBand[], target: number): void {
  let difference = Math.round(target * values.length) - values.reduce((sum, value) => sum + value, 0);
  for (let guard = 0; difference !== 0 && guard < 10_000; guard += 1) {
    let moved = false;
    for (let position = 0; position < values.length && difference !== 0; position += 1) {
      const [min, max] = BAND_RANGE[bands[position] as StressBand];
      const value = values[position] ?? 0;
      if (difference > 0 && value < max) {
        values[position] = value + 1;
        difference -= 1;
        moved = true;
      } else if (difference < 0 && value > min) {
        values[position] = value - 1;
        difference += 1;
        moved = true;
      }
    }
    if (!moved) break;
  }
}

export function stressView(dataset: DemoDataset, day: string): ViewResult<StressDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || strapOff(record) || record.stress === null) {
    return { status: 'no_data' };
  }

  const { average, zones } = record.stress;
  const bands = bandOrder(zones, index);
  const rng = seeded(index, SALT);
  const values = bands.map((band) => {
    const [min, max] = BAND_RANGE[band];
    return min + Math.floor(rng() * (max - min + 1));
  });
  fitAverage(values, bands, average);

  const halfHours: StressHalfHour[] = Array.from({ length: SLOTS }, (_, slot) => {
    const waking = slot >= WAKING_FIRST_SLOT && slot <= WAKING_LAST_SLOT;
    return {
      slot,
      at: isoAt(day, slot * SLOT_MINUTES),
      value: waking ? (values[slot - WAKING_FIRST_SLOT] ?? null) : null,
    };
  });

  const hours: (number | null)[] = Array.from({ length: 24 }, (_, hour) => {
    const known = halfHours.flatMap((entry) =>
      Math.floor(entry.slot / 2) === hour && entry.value !== null ? [entry.value] : [],
    );
    return known.length === 0 ? null : known.reduce((sum, value) => sum + value, 0) / known.length;
  });
  let latestHour: number | null = null;
  for (let hour = 23; hour >= 0; hour -= 1) {
    if (hours[hour] === null) continue;
    latestHour = hour;
    break;
  }

  return {
    status: 'ok',
    value: {
      average,
      zones,
      minutesCounted: zones.low + zones.medium + zones.high,
      halfHours,
      hours,
      latestHour,
    },
  };
}
