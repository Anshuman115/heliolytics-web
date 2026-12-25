/**
 * Sleep score: the night's score and the two factors the app rates, Time
 * asleep and Staying asleep. The dataset has no served score, so the score is
 * derived from the same two factors: the share of the 8-hour need asleep and
 * the awake minutes after sleep started. A trimmed night is left unscored,
 * as the app shows it.
 */
import { sleepBandFor } from '@shared/lib/demo';
import type { DemoDataset, ReadinessBand } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { asleepMinutes, dayAt, dayIndex, strapOff } from '@shared/lib/views/day/helpers';
import {
  AWAKE_BOUNDS,
  demoSleepScore,
  rateAwake,
  SLEEP_NEED_MIN,
  type SleepFactorRating,
} from '@shared/lib/demo/sleep-score';

export { SLEEP_NEED_MIN, type SleepFactorRating };

export type SleepScoreFactor = {
  key: 'asleep' | 'awakeAfterOnset';
  label: string;
  value: number;
  unit: 'min';
  need: number | null;
  rating: SleepFactorRating;
};

export type SleepScoreThresholds = {
  onTrackPct: number;
  holdingBackPct: number;
  awake: { helpingMaxMin: number; onTrackMaxMin: number; holdingBackMaxMin: number };
};

export type SleepScoreDay = {
  score: number;
  band: ReadinessBand;
  factors: SleepScoreFactor[];
  thresholds: SleepScoreThresholds;
};

/** The backend's rating bounds for the two factors. */
const THRESHOLDS: SleepScoreThresholds = {
  onTrackPct: 90,
  holdingBackPct: 75,
  awake: AWAKE_BOUNDS,
};

function rateAsleep(value: number, need: number): SleepFactorRating {
  const percent = (value * 100) / need;
  if (percent >= THRESHOLDS.onTrackPct) return 'onTrack';
  if (percent >= THRESHOLDS.holdingBackPct) return 'holdingBackALittle';
  return 'holdingBack';
}

export function sleepScoreView(dataset: DemoDataset, day: string): ViewResult<SleepScoreDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  const main = record?.sleep.main ?? null;
  if (!record || index < 0 || strapOff(record) || main === null) {
    return { status: 'no_data' };
  }
  const score = demoSleepScore(main);
  if (score === null) return { status: 'no_data' };

  const asleep = asleepMinutes(main);
  const awake = main.stages.wake;
  const asleepRating = rateAsleep(asleep, SLEEP_NEED_MIN);
  const awakeRating = rateAwake(awake);

  return {
    status: 'ok',
    value: {
      score,
      band: sleepBandFor(score),
      factors: [
        {
          key: 'asleep',
          label: 'Time asleep',
          value: asleep,
          unit: 'min',
          need: SLEEP_NEED_MIN,
          rating: asleepRating,
        },
        {
          key: 'awakeAfterOnset',
          label: 'Staying asleep',
          value: awake,
          unit: 'min',
          need: null,
          rating: awakeRating,
        },
      ],
      thresholds: THRESHOLDS,
    },
  };
}
