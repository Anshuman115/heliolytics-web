import { istDayStart } from '@shared/lib/dates';
import { clockAt, formatDayLong, formatDayShort } from '@shared/lib/format';
import type { HealthDay, Sample } from '@shared/lib/health/types';

/** A sample placed on the clock: `minute` is minutes after the day's IST midnight. A null value is a break. */
export type ClockPoint = { minute: number; clock: string; value: number | null };

/** A day in a range chart; a null value is a gap that must stay visible. */
export type RangePoint = {
  date: string;
  tick: string;
  dateLabel: string;
  value: number | null;
  /** Extra words for the tooltip, such as the SpO2 sample count. */
  note?: string;
};

/** Samples further apart than this are not joined. */
const BREAK_MIN = 30;

/** A day's samples at their real times, with a null point wherever the line breaks. */
export function clockPoints(date: string, samples: readonly Sample[]): ClockPoint[] {
  const midnight = istDayStart(date);
  const points: ClockPoint[] = [];
  let previous: number | null = null;
  for (const { time, value } of samples) {
    const minute = (time - midnight) / 60_000;
    if (previous !== null && minute - previous > BREAK_MIN) {
      const middle = (previous + minute) / 2;
      points.push({ minute: middle, clock: clockAt(middle), value: null });
    }
    points.push({ minute, clock: clockAt(minute), value });
    previous = minute;
  }
  return points;
}

/** True for a sample with no neighbour to draw a line to. */
export function isLone(points: readonly ClockPoint[], index: number): boolean {
  return (
    points[index]?.value != null && points[index - 1]?.value == null && points[index + 1]?.value == null
  );
}

/** One point per day for a range chart; the day's own value or a gap. */
export function rangeSeries(
  days: readonly HealthDay[],
  pick: (day: HealthDay) => { value: number | null; note?: string },
): RangePoint[] {
  return days.map((day) => {
    const { value, note } = pick(day);
    return {
      date: day.date,
      tick: formatDayShort(day.date),
      dateLabel: formatDayLong(day.date),
      value,
      ...(note ? { note } : {}),
    };
  });
}

/**
 * Evenly spaced axis ticks that contain every value: the domain rounds out to
 * the step, so the labels stay uniform instead of jumping 30 then 20.
 */
export function axisTicks(values: readonly (number | null)[], step: number): number[] | null {
  const known = values.filter((value): value is number => value !== null);
  if (known.length === 0) return null;
  const lo = Math.floor(Math.min(...known) / step) * step;
  const hi = Math.ceil(Math.max(...known) / step) * step;
  const top = hi - lo < step * 2 ? lo + step * 2 : hi;
  return Array.from({ length: Math.round((top - lo) / step) + 1 }, (_, index) => lo + index * step);
}

/** A value to the given decimals, as a number; a missing one stays null. */
export function rounded(value: number | null, digits = 0): number | null {
  return value === null ? null : Number(value.toFixed(digits));
}

/** `2 samples`, `1 sample`, `0 samples`. */
export function sampleWord(samples: number): string {
  return `${samples} ${samples === 1 ? 'sample' : 'samples'}`;
}

/** `+0.3 °C from normal`, `-0.4 °C from normal`; a zero keeps its sign. */
export function formatDeviation(deviation: number): string {
  const sign = deviation >= 0 ? '+' : '-';
  return `${sign}${Math.abs(deviation).toFixed(1)} °C from normal`;
}

/** `30 days to 20 Dec` for descriptions and summaries. */
export function rangeLabel(days: readonly HealthDay[], windowEnd: string): string {
  return `${days.length} days to ${formatDayShort(windowEnd)}`;
}

/**
 * A chart summary: the range, the lowest and highest known value, and the
 * days without one, named when few so a strap-off gap is readable without
 * seeing the chart.
 */
export function seriesSummary(
  name: string,
  unit: string,
  points: readonly RangePoint[],
  label: string,
): string {
  const known = points.filter((point): point is RangePoint & { value: number } => point.value !== null);
  const missing = points.filter((point) => point.value === null).map((point) => point.tick);
  const gap =
    missing.length === 0
      ? ''
      : missing.length <= 4
        ? ` No value on ${missing.join(', ')}.`
        : ` ${missing.length} days without a value.`;
  if (known.length === 0) return `${name}, ${label}: no values.${gap}`;
  const values = known.map((point) => point.value);
  return `${name}, ${label}: from ${Math.min(...values)} to ${Math.max(...values)} ${unit}.${gap}`;
}
