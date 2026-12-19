import { parseDay, type ReadinessBand } from '@/lib/demo';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** `20 Dec`, from a day key. Fixed English names: server and browser always agree. */
export function formatDayShort(date: string): string {
  const [, month, day] = parseDay(date);
  return `${day} ${MONTHS[month - 1]}`;
}

/** `Sun 20 Dec`. */
export function formatDayLong(date: string): string {
  const [year, month, day] = parseDay(date);
  return `${WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]} ${formatDayShort(date)}`;
}

/** `20 Dec, 07:30` from an IST ISO timestamp, read from the string so no time zone applies. */
export function formatIst(iso: string): string {
  return `${formatDayShort(iso.slice(0, 10))}, ${iso.slice(11, 16)}`;
}

/** `7 h 24 m` parts for minutes. */
export function splitMinutes(minutes: number): { hours: number; minutes: number } {
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

export function formatDuration(minutes: number): string {
  const { hours, minutes: rest } = splitMinutes(minutes);
  return hours > 0 ? `${hours}h ${rest}m` : `${rest}m`;
}

export const BAND_LABEL: Record<ReadinessBand, string> = { good: 'Good', fair: 'Fair', low: 'Low' };
