/**
 * IST calendar helpers. The backend calendar is fixed to UTC+05:30, so day
 * keys are derived by shifting the instant, never by the host's local zone.
 */

export const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;
const DAY_MS = 86_400_000;
const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** An epoch time as an ISO-shaped IST string, for the formatters that read clock and day from the string. */
export function istStamp(time: number): string {
  return new Date(time + IST_OFFSET_MS).toISOString();
}

/** Epoch time of the IST midnight that starts a day key. */
export function istDayStart(date: string): number {
  return dayStartMs(date) - IST_OFFSET_MS;
}

/** `YYYY-MM-DD` IST calendar date for an instant. */
export function anchorFromDate(date: Date): string {
  const time = date.getTime();
  if (Number.isNaN(time)) throw new RangeError('anchorFromDate received an invalid Date');
  return new Date(time + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** Year, month (1-12) and day of a `YYYY-MM-DD` key. */
export function parseDay(date: string): [year: number, month: number, day: number] {
  const match = DAY_PATTERN.exec(date);
  if (!match) throw new RangeError(`Expected a YYYY-MM-DD date, received "${date}"`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function dayStartMs(date: string): number {
  const [year, month, day] = parseDay(date);
  return Date.UTC(year, month - 1, day);
}

/** Whole calendar days from `b` to `a` (positive when `a` is later). */
export function diffDays(a: string, b: string): number {
  return (dayStartMs(a) - dayStartMs(b)) / DAY_MS;
}

/** Local-midnight Date for a day key; only its calendar fields are meaningful. */
export function dayToLocalDate(date: string): Date {
  const [year, month, day] = parseDay(date);
  return new Date(year, month - 1, day);
}

/** Day key from the local calendar fields of a Date (the inverse of `dayToLocalDate`). */
export function localDateToDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Shift a day key by whole calendar days. */
export function addDays(date: string, days: number): string {
  return new Date(dayStartMs(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * ISO timestamp in IST for a minute offset from local midnight. Negative
 * offsets reach into the previous day, which is how a night crosses midnight.
 */
export function isoAt(date: string, minutes: number): string {
  const dayShift = Math.floor(minutes / 1440);
  const local = minutes - dayShift * 1440;
  const hours = String(Math.floor(local / 60)).padStart(2, '0');
  const mins = String(local % 60).padStart(2, '0');
  return `${addDays(date, dayShift)}T${hours}:${mins}:00+05:30`;
}
