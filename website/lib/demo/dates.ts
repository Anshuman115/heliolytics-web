/**
 * IST calendar helpers. The backend calendar is fixed to UTC+05:30, so day
 * keys are derived by shifting the instant, never by the host's local zone.
 */

const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;
const DAY_MS = 86_400_000;
const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `YYYY-MM-DD` IST calendar date for an instant. */
export function anchorFromDate(date: Date): string {
  const time = date.getTime();
  if (Number.isNaN(time)) throw new RangeError('anchorFromDate received an invalid Date');
  return new Date(time + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function dayStartMs(date: string): number {
  const match = DAY_PATTERN.exec(date);
  if (!match) throw new RangeError(`Expected a YYYY-MM-DD date, received "${date}"`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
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
