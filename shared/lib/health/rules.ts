import type { SleepStages } from '../demo/types';
import type { ReadinessBand, ReadinessVerdict } from './types';

/** SpO2 reports a daily value only from this many samples upward. */
export const MIN_SPO2_SAMPLES = 3;

/** Readiness: good >= 75, fair 60-74, low < 60. */
export function readinessBandFor(score: number): ReadinessBand {
  if (score >= 75) return 'good';
  if (score >= 60) return 'fair';
  return 'low';
}

/** Sleep score: good >= 67, fair 34-66, low <= 33. */
export function sleepBandFor(score: number): ReadinessBand {
  if (score >= 67) return 'good';
  if (score >= 34) return 'fair';
  return 'low';
}

/** Push >= 88, Train 75-87, Easy 60-74, Rest < 60. */
export function verdictFor(score: number): ReadinessVerdict {
  if (score >= 88) return 'Push';
  if (score >= 75) return 'Train';
  if (score >= 60) return 'Easy';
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
