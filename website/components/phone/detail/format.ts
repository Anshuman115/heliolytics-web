/** Formatting the app's detail screens share; every value is read, never derived. */

/** `7h 46m`, the app's hours-and-minutes value. */
export function hoursMinutes(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

/** `25m` under an hour, otherwise `7h 46m`, as Night, Sleep score and Health write it. */
export function compactDuration(minutes: number): string {
  return minutes < 60 ? `${minutes}m` : hoursMinutes(minutes);
}

/** `+2` or `−3`, the app's signed move. */
export function signed(value: number, digits = 0): string {
  if (value === 0) return `+${(0).toFixed(digits)}`;
  const text = Math.abs(value).toFixed(digits);
  return value > 0 ? `+${text}` : `−${text}`;
}

/** A number with the given decimal places; a missing value is the app's em dash. */
export function decimal(value: number | null | undefined, digits = 0): string {
  return value === null || value === undefined ? '—' : value.toFixed(digits);
}

/** `2,340`, grouping with no decimals. */
export function grouped(value: number): string {
  return value.toLocaleString('en-US');
}

/** `08:24`, the clock `minutes` after midnight. */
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
