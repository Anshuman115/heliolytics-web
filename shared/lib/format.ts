/**
 * Every display formatter the dashboard and the phone replica share: day
 * labels, clock times, durations and numbers. Each behaviour lives here once.
 * Day keys are `YYYY-MM-DD`; timestamps are IST ISO strings read from the
 * string, so no time zone applies.
 */
import { parseDay } from './dates';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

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

/** `Sunday`, from a day key. */
export function weekdayLong(date: string): string {
  const [year, month, day] = parseDay(date);
  return WEEKDAYS_LONG[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? '';
}

/** `20–26 Dec` inside one month, `28 Nov–4 Dec` across two. */
export function formatDayRange(start: string, end: string): string {
  const [, startMonth, startDay] = parseDay(start);
  const [, endMonth, endDay] = parseDay(end);
  return startMonth === endMonth
    ? `${startDay}–${endDay} ${MONTHS[endMonth - 1]}`
    : `${startDay} ${MONTHS[startMonth - 1]}–${endDay} ${MONTHS[endMonth - 1]}`;
}

/** `20 Dec, 07:30` from an IST ISO timestamp. */
export function formatIst(iso: string): string {
  return `${formatDayShort(iso.slice(0, 10))}, ${clockTime(iso)}`;
}

/** `07:30` from an IST ISO timestamp. */
export function clockTime(iso: string): string {
  return iso.slice(11, 16);
}

/** `08:24`, the clock `minutes` after midnight; wraps past midnight, so -120 reads `22:00`. */
export function clockAt(minutes: number): string {
  const fromMidnight = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(fromMidnight / 60);
  const mins = fromMidnight % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/** Minutes after midnight of an IST ISO timestamp, read from the string. */
export function minuteOf(iso: string): number {
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
}

/** `7 h 24 m` parts for minutes. */
export function splitMinutes(minutes: number): { hours: number; minutes: number } {
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/** `7h 24m`, or `24m` under an hour, as the dashboard writes a duration. */
export function formatDuration(minutes: number): string {
  const { hours, minutes: rest } = splitMinutes(minutes);
  return hours > 0 ? `${hours}h ${rest}m` : `${rest}m`;
}

/** `7h 04m`, the phone's padded duration; a missing value is the app's em dash. */
export function formatDurationPadded(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return '—';
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

/** `25m` under an hour, otherwise `7h 46m`, as Night, Sleep score and Health write it. */
export function compactDuration(minutes: number): string {
  return minutes < 60 ? `${minutes}m` : formatDurationPadded(minutes);
}

/** `45:00`, or `1:05:00` past an hour, the app's workout duration clock. */
export function formatDurationClock(minutes: number): string {
  const { hours, minutes: rest } = splitMinutes(minutes);
  return hours > 0 ? `${hours}:${String(rest).padStart(2, '0')}:00` : `${minutes}:00`;
}

/** `1,204`, en-US grouping; `digits` decimals when a reading carries them. */
export function count(value: number, digits = 0): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** A number with the given decimal places; a missing value is the app's em dash. */
export function decimal(value: number | null | undefined, digits = 0): string {
  return value === null || value === undefined ? '—' : value.toFixed(digits);
}

/** `+2` or `−3`, the app's signed move. */
export function signed(value: number, digits = 0): string {
  if (value === 0) return `+${(0).toFixed(digits)}`;
  const text = Math.abs(value).toFixed(digits);
  return value > 0 ? `+${text}` : `−${text}`;
}

/** `0.3` or `38`, dropping a trailing `.0` as the app's band copy writes it. */
export function decimalTrimmed(value: number): string {
  const text = value.toFixed(1);
  return text.endsWith('.0') ? text.slice(0, -2) : text;
}
