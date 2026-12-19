import type { CompactSeries, DemoDay } from '@/lib/demo';
import { formatDayLong, formatDayShort } from './format';

/** An offset point of a compact series, placed on the clock: `minute` is minutes after midnight. */
export type ClockPoint = { minute: number; clock: string; value: number };

/** A day in a range chart; a null value is a gap that must stay visible. */
export type RangePoint = {
  date: string;
  tick: string;
  dateLabel: string;
  value: number | null;
  /** Extra words for the tooltip, such as the SpO2 sample count. */
  note?: string;
};

/**
 * Minutes after midnight from an IST timestamp, read from the string so no
 * time zone applies. `2026-12-20T07:30:00+05:30` is 450.
 */
export function minutesOf(iso: string): number {
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
}

/** `07:30` for 450 minutes; wraps past midnight, so -120 reads `22:00`. */
export function clockLabel(minute: number): string {
  const local = ((minute % 1440) + 1440) % 1440;
  const hours = String(Math.floor(local / 60)).padStart(2, '0');
  const minutes = String(local % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** A compact series as clock points, keeping every sample. */
export function clockPoints(series: CompactSeries): ClockPoint[] {
  const start = minutesOf(series.start);
  const points: ClockPoint[] = [];
  series.offsets.forEach((offset, index) => {
    const value = series.values[index];
    if (value === undefined) return;
    const minute = start + offset;
    points.push({ minute, clock: clockLabel(minute), value });
  });
  return points;
}

/** One point per day for a range chart; the day's own value or a gap. */
export function rangeSeries(
  days: readonly DemoDay[],
  pick: (day: DemoDay) => { value: number | null; note?: string },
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
export function rangeLabel(days: readonly DemoDay[], windowEnd: string): string {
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
