/**
 * Sleep regularity: the app's 7-night index and 30-night strip.
 *
 * Each night is scored against the usual onset and wake in the window, then
 * banded Regular / Fair / Irregular at the app's 70 and 50 cut-offs. Fewer
 * than seven worn nights is not enough history, and a strap-off day has no
 * reading at all.
 */

import type { DemoDataset } from '@shared/lib/demo/types';
import type { ViewResult } from '@shared/lib/views/types';
import {
  circularMean,
  clamp,
  clockDistance,
  clockMinutesOf,
  dayIndexOf,
  formatClock,
  isStrapOff,
  meanOf,
} from './derive';

/** The app's strip cut-offs. */
export const REGULARITY_REGULAR_FLOOR = 70;
export const REGULARITY_FAIR_FLOOR = 50;

/** A score needs at least this many worn nights. */
export const REGULARITY_MIN_NIGHTS = 7;

export type RegularityBand = 'regular' | 'fair' | 'irregular';

/** One scored night, oldest first. */
export type RegularityNight = {
  date: string;
  onset: string;
  wake: string;
  score: number;
  band: RegularityBand;
};

export type RegularityValue = {
  /** The requested window: seven nights for the hero, thirty for the strip. */
  nights: 7 | 30;
  minNights: number;
  nightsScored: number;
  /** Mean of the night scores, 0 to 100. */
  index: number;
  band: RegularityBand;
  usual: { onset: string; wake: string };
  scores: RegularityNight[];
  /** One band per existing day in the window, oldest first; null is a gap. */
  dots: (RegularityBand | null)[];
};

/** The app's band for a 0 to 100 nightly score. */
export function regularityBandFor(score: number): RegularityBand {
  if (score >= REGULARITY_REGULAR_FLOOR) return 'regular';
  if (score >= REGULARITY_FAIR_FLOOR) return 'fair';
  return 'irregular';
}

type NightRead = { date: string; onsetMinute: number; wakeMinute: number };

/** Score one night against the window's usual bed and wake times. */
function scoreNight(night: NightRead, usualOnset: number, usualWake: number): number {
  const penalty =
    clockDistance(night.onsetMinute, usualOnset) * 1.15 +
    clockDistance(night.wakeMinute, usualWake) * 1.15;
  return clamp(Math.round(100 - penalty), 0, 100);
}

export function regularityView(
  dataset: DemoDataset,
  day: string,
  nights: 7 | 30,
): ViewResult<RegularityValue> {
  const endIndex = dayIndexOf(dataset, day);
  if (endIndex < 0) return { status: 'no_data' };
  const endDay = dataset.days[endIndex];
  if (!endDay || isStrapOff(endDay)) return { status: 'no_data' };

  const startIndex = Math.max(0, endIndex - nights + 1);
  const windowDays = dataset.days.slice(startIndex, endIndex + 1);
  const reads: NightRead[] = [];

  for (const entry of windowDays) {
    const main = entry.sleep.main;
    const onsetMinute = main ? clockMinutesOf(main.start) : null;
    const wakeMinute = main ? clockMinutesOf(main.end) : null;
    if (onsetMinute === null || wakeMinute === null) continue;
    reads.push({ date: entry.date, onsetMinute, wakeMinute });
  }

  if (reads.length < REGULARITY_MIN_NIGHTS) {
    return { status: 'insufficient', needed: REGULARITY_MIN_NIGHTS, have: reads.length };
  }

  const usualOnset = circularMean(reads.map((night) => night.onsetMinute));
  const usualWake = circularMean(reads.map((night) => night.wakeMinute));
  const scores: RegularityNight[] = reads.map((night) => {
    const score = scoreNight(night, usualOnset, usualWake);
    return {
      date: night.date,
      onset: formatClock(night.onsetMinute),
      wake: formatClock(night.wakeMinute),
      score,
      band: regularityBandFor(score),
    };
  });
  const bandByDate = new Map(scores.map((night) => [night.date, night.band]));
  const dots = windowDays.map((entry) => bandByDate.get(entry.date) ?? null);

  const index = Math.round(meanOf(scores.map((night) => night.score)) ?? 0);
  return {
    status: 'ok',
    value: {
      nights,
      minNights: REGULARITY_MIN_NIGHTS,
      nightsScored: scores.length,
      index,
      band: regularityBandFor(index),
      usual: { onset: formatClock(usualOnset), wake: formatClock(usualWake) },
      scores,
      dots,
    },
  };
}
