import type { DemoDay, ReadinessVerdict } from '@/lib/demo';
import { parseDay } from '@/lib/demo';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function calendar(date: string): { month: number; day: number; weekday: number } {
  const [year, month, day] = parseDay(date);
  return { month, day, weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay() };
}

/** `20 Dec`. */
export function shortDay(date: string): string {
  const { month, day } = calendar(date);
  return `${day} ${MONTHS[month - 1]}`;
}

/** `Sat 20 Dec`, the app's Today header and history labels. */
export function longDay(date: string): string {
  const { month, day, weekday } = calendar(date);
  return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]}`;
}

/** `07:42` from an IST ISO timestamp. */
export function clockTime(iso: string): string {
  return iso.slice(11, 16);
}

/** `7h 46m`; a null reads as the app's em dash. */
export function duration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return '—';
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

/** `1,204`, en-US grouping with no decimals. */
export function count(value: number): string {
  return value.toLocaleString('en-US');
}

/** `84.2`: training load with the app's single decimal. */
export function load(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : value.toFixed(1);
}


/** Day tone: Push, Train and a missing verdict are on days; Easy and Rest are off. */
export function toneForVerdict(verdict: ReadinessVerdict | null | undefined): 'on' | 'off' {
  return verdict === 'Easy' || verdict === 'Rest' ? 'off' : 'on';
}

const BAND_WORD = { good: 'good', fair: 'fair', low: 'low' } as const;

/** The text alternative of one day dot, as the dashboard replica also writes it. */
export function dotLabel(day: DemoDay | undefined, date: string): string {
  const when = shortDay(date);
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
