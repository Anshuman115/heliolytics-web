/**
 * Sleep score: the night's score and the two factors the app rates, Time
 * asleep and Staying asleep. The dataset has no served score, so the score is
 * derived from the same two factors: the share of the 8-hour need asleep and
 * the awake minutes after sleep started. A trimmed night is left unscored,
 * as the app shows it.
 */
import { bandFor } from '@shared/lib/demo';
import type { DemoDataset, ReadinessBand } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { asleepMinutes, clamp, dayAt, dayIndex, strapOff } from '@shared/lib/views/day/helpers';

/** The backend goals default: eight hours in bed asleep. */
export const SLEEP_NEED_MIN = 480;

export type SleepFactorRating = 'helping' | 'onTrack' | 'holdingBackALittle' | 'holdingBack';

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
  awake: { helpingMaxMin: 20, onTrackMaxMin: 30, holdingBackMaxMin: 45 },
};

const AWAKE_QUALITY: Record<SleepFactorRating, number> = {
  helping: 1,
  onTrack: 0.85,
  holdingBackALittle: 0.6,
  holdingBack: 0.35,
};

function rateAsleep(value: number, need: number): SleepFactorRating {
  const percent = (value * 100) / need;
  if (percent >= THRESHOLDS.onTrackPct) return 'onTrack';
  if (percent >= THRESHOLDS.holdingBackPct) return 'holdingBackALittle';
  return 'holdingBack';
}

function rateAwake(value: number): SleepFactorRating {
  if (value < THRESHOLDS.awake.helpingMaxMin) return 'helping';
  if (value <= THRESHOLDS.awake.onTrackMaxMin) return 'onTrack';
  if (value <= THRESHOLDS.awake.holdingBackMaxMin) return 'holdingBackALittle';
  return 'holdingBack';
}

export function sleepScoreView(dataset: DemoDataset, day: string): ViewResult<SleepScoreDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  const main = record?.sleep.main ?? null;
  if (!record || index < 0 || strapOff(record) || main === null) {
    return { status: 'no_data' };
  }
  // The app shows no score for a night whose stage timeline was trimmed.
  if (main.truncated) return { status: 'no_data' };

  const asleep = asleepMinutes(main);
  const awake = main.stages.wake;
  const asleepRating = rateAsleep(asleep, SLEEP_NEED_MIN);
  const awakeRating = rateAwake(awake);
  const asleepShare = clamp(asleep / SLEEP_NEED_MIN, 0, 1);
  const score = clamp(
    Math.round(100 * (0.7 * asleepShare + 0.3 * AWAKE_QUALITY[awakeRating])),
    1,
    100,
  );

  return {
    status: 'ok',
    value: {
      score,
      band: bandFor(score),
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
