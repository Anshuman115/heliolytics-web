/**
 * VO2 max: the carried estimate, the band it falls in for a fixed demo
 * profile, the runs behind it and the last 30 days.
 *
 * The dataset stores no VO2 max, so the estimate is derived from the day index
 * and a fixed salt and stays identical when the anchor moves. The runs and the
 * strip come from the dataset's recorded Run and Hike workouts.
 */

import type { DemoDataset, Workout } from '@shared/lib/demo/types';
import type { ViewResult } from '@shared/lib/views/types';
import {
  clamp,
  dayIndexOf,
  derivedUnit,
  isStrapOff,
  roundTo,
} from './derive';

export const VO2_MAX_UNIT = 'ml/kg/min';

/** The five bands of the app's age and sex scale, low to top. */
export type Vo2MaxBandLabel = 'Low' | 'Fair' | 'Good' | 'Great' | 'Top';

export type Vo2MaxBand = {
  label: Vo2MaxBandLabel;
  low: number;
  /** Null for the open top band. */
  high: number | null;
};

export type Vo2MaxScale = { caption: string; bands: Vo2MaxBand[] };

export const VO2_MAX_SCALE: Vo2MaxScale = {
  caption: 'FOR MEN 30–39',
  bands: [
    { label: 'Low', low: 0, high: 35 },
    { label: 'Fair', low: 35, high: 41 },
    { label: 'Good', low: 41, high: 47 },
    { label: 'Great', low: 47, high: 53 },
    { label: 'Top', low: 53, high: null },
  ],
};

export type Vo2MaxSource = {
  date: string;
  sport: string;
  value: number;
};

export type Vo2MaxTotal = {
  date: string;
  value: number | null;
  /** New when a run arrived that day, carried otherwise; null is a gap. */
  weight: 'new' | 'carried' | null;
};

export type Vo2MaxValue = {
  value: number;
  unit: typeof VO2_MAX_UNIT;
  band: Vo2MaxBand;
  bandIndex: number;
  scale: Vo2MaxScale;
  /** The age the estimate is good for, as the app's `Good for 34` chip. */
  fitnessAgeYears: number;
  sources: Vo2MaxSource[];
  runs: number;
  /** The last 30 existing days, oldest first. */
  totals30: Vo2MaxTotal[];
};

const VO2_SALT = 0x564f32;

/** The band a value falls in. */
export function vo2MaxBandFor(value: number): Vo2MaxBand {
  return (
    VO2_MAX_SCALE.bands.find(
      (band) => value >= band.low && (band.high === null || value < band.high),
    ) ?? VO2_MAX_SCALE.bands[VO2_MAX_SCALE.bands.length - 1]
  );
}

/** The derived estimate for one day index. */
function valueForIndex(index: number): number {
  const base = 41.5 + 5.5 * Math.sin(index / 43 + 0.7) + 2.8 * Math.sin(index / 9.5);
  const jitter = (derivedUnit(index, VO2_SALT) - 0.5) * 3;
  return roundTo(clamp(base + jitter, 28, 62), 1);
}

/** Recorded workouts that feed the estimate: Run and Hike carry steps. */
function isRun(workout: Workout): boolean {
  return workout.steps > 0;
}

export function vo2MaxView(
  dataset: DemoDataset,
  day: string,
): ViewResult<Vo2MaxValue> {
  const endIndex = dayIndexOf(dataset, day);
  if (endIndex < 0) return { status: 'no_data' };
  const endDay = dataset.days[endIndex];
  if (!endDay || isStrapOff(endDay)) return { status: 'no_data' };

  const value = valueForIndex(endIndex);
  const band = vo2MaxBandFor(value);

  const sources: Vo2MaxSource[] = [];
  for (let index = endIndex; index >= 0 && sources.length < 4; index -= 1) {
    const entry = dataset.days[index];
    const workout = entry?.workouts.find(isRun);
    if (!entry || !workout) continue;
    sources.push({ date: entry.date, sport: workout.sport, value: valueForIndex(index) });
  }

  const startIndex = Math.max(0, endIndex - 29);
  const totals30: Vo2MaxTotal[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    const entry = dataset.days[index];
    if (!entry) continue;
    if (isStrapOff(entry)) {
      totals30.push({ date: entry.date, value: null, weight: null });
      continue;
    }
    totals30.push({
      date: entry.date,
      value: valueForIndex(index),
      weight: entry.workouts.some(isRun) ? 'new' : 'carried',
    });
  }

  return {
    status: 'ok',
    value: {
      value,
      unit: VO2_MAX_UNIT,
      band,
      bandIndex: VO2_MAX_SCALE.bands.indexOf(band),
      scale: VO2_MAX_SCALE,
      fitnessAgeYears: clamp(Math.round(52 - value * 0.42), 20, 79),
      sources,
      runs: sources.length,
      totals30,
    },
  };
}
