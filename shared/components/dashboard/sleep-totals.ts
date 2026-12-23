import { formatDuration } from '@shared/lib/format';
import type { SleepSession } from '@shared/lib/health/types';

/** `7h 24m`, or `n/a` for minutes that are missing. */
export function duration(minutes: number | null): string {
  return minutes === null ? 'n/a' : formatDuration(Math.round(minutes));
}

/** Minutes asleep over the sessions; null when any of them is unknown. */
export function totalAsleep(sessions: readonly SleepSession[]): number | null {
  return sessions.reduce<number | null>(
    (sum, session) => (sum === null || session.asleep === null ? null : sum + Math.round(session.asleep)),
    0,
  );
}
