import type { SleepStages } from '../demo/types';
import type { ReadinessBand, ReadinessVerdict } from './types';

/** A score needs at least this many prior nights with data. */
export const MIN_BASELINE_NIGHTS = 14;

/** SpO2 reports a daily value only from this many samples upward. */
export const MIN_SPO2_SAMPLES = 3;

/** Good >= 67, fair 34-66, low <= 33. */
export function bandFor(score: number): ReadinessBand {
  if (score >= 67) return 'good';
  if (score >= 34) return 'fair';
  return 'low';
}

/** Push >= 80, Train 67-79, Easy 34-66, Rest < 34. */
export function verdictFor(score: number): ReadinessVerdict {
  if (score >= 80) return 'Push';
  if (score >= 67) return 'Train';
  if (score >= 34) return 'Easy';
  return 'Rest';
}

export type StressZone = 'low' | 'medium' | 'high';

/** Low < 40, medium 40-<80, high >= 80. */
export function stressZone(stress: number): StressZone {
  if (stress >= 80) return 'high';
  if (stress >= 40) return 'medium';
  return 'low';
}

/** round(100 x asleep / time in bed), with wake counted as in bed. */
export function sleepEfficiency(stages: SleepStages): number {
  const asleep = stages.deep + stages.light + stages.rem;
  const timeInBed = asleep + stages.wake;
  if (timeInBed <= 0) return 0;
  return Math.round((100 * asleep) / timeInBed);
}
