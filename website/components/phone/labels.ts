/** The phone's own labels and day rules: not formatting, so they live apart from `lib/format`. */
import type { DemoDay, ReadinessVerdict } from '@shared/lib/demo';
import { formatDayShort } from '@shared/lib/format';

/** Day tone: Push, Train and a missing verdict are on days; Easy and Rest are off. */
export function toneForVerdict(verdict: ReadinessVerdict | null | undefined): 'on' | 'off' {
  return verdict === 'Easy' || verdict === 'Rest' ? 'off' : 'on';
}

const BAND_WORD = { good: 'good', fair: 'fair', low: 'low' } as const;

/** The text alternative of one day dot, as the dashboard replica also writes it. */
export function dotLabel(day: DemoDay | undefined, date: string): string {
  const when = formatDayShort(date);
  if (!day) return `${when}, no data`;
  const { readiness } = day;
  if (readiness.status === 'scored' && readiness.band) {
    return `${when}, readiness ${readiness.score}, ${BAND_WORD[readiness.band]}`;
  }
  const words: Record<string, string> = {
    calibrating: 'readiness calibrating',
    no_baseline: 'no baseline',
    no_data: 'no data',
    pending: 'readiness scoring soon',
  };
  return `${when}, ${words[readiness.status] ?? 'no data'}`;
}
