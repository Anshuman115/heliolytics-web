import type { SleepSession } from './types';

/** The backend goals default: eight hours in bed asleep. */
export const SLEEP_NEED_MIN = 480;

export type SleepFactorRating = 'helping' | 'onTrack' | 'holdingBackALittle' | 'holdingBack';

/** The backend's bounds for the awake minutes after sleep started. */
export const AWAKE_BOUNDS = { helpingMaxMin: 20, onTrackMaxMin: 30, holdingBackMaxMin: 45 };

const AWAKE_QUALITY: Record<SleepFactorRating, number> = {
  helping: 1,
  onTrack: 0.85,
  holdingBackALittle: 0.6,
  holdingBack: 0.35,
};

export function rateAwake(minutes: number): SleepFactorRating {
  if (minutes < AWAKE_BOUNDS.helpingMaxMin) return 'helping';
  if (minutes <= AWAKE_BOUNDS.onTrackMaxMin) return 'onTrack';
  if (minutes <= AWAKE_BOUNDS.holdingBackMaxMin) return 'holdingBackALittle';
  return 'holdingBack';
}

/**
 * The demo's sleep score, from the two factors the app rates. A trimmed night
 * is left unscored, as the app shows it.
 */
export function demoSleepScore(session: SleepSession): number | null {
  if (session.truncated) return null;
  const { deep, light, rem, wake } = session.stages;
  const asleepShare = Math.min(1, (deep + light + rem) / SLEEP_NEED_MIN);
  const score = Math.round(100 * (0.7 * asleepShare + 0.3 * AWAKE_QUALITY[rateAwake(wake)]));
  return Math.min(100, Math.max(1, score));
}
