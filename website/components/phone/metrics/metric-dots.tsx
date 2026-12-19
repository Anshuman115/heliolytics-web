'use client';

import { Dot, type DotKind } from '@/components/dots/dot';
import { ThirtyDots, type ThirtyDotsDay } from '@/components/dots/thirty-dots';
import type { MetricBand } from '@/lib/views';
import { formatDayShort } from '@/lib/format';
import { Caption, TodayCard } from '../today/today-card';
import type { MetricPoint } from './series';

const BAND_KIND: Record<MetricBand, DotKind> = { good: 'good', fair: 'fair', low: 'low' };

export type MetricLegend = { kind: DotKind; word: string };

/** The 30 dots for a metric: the app's band kinds, with the shown day haloed. */
export function dotsFor(
  points: readonly MetricPoint[],
  words: Record<MetricBand, string>,
  formatValue: (value: number) => string,
): ThirtyDotsDay[] {
  return points.map((point, index) => {
    const last = index === points.length - 1;
    const kind: DotKind = !point.exists
      ? 'empty'
      : point.band
        ? BAND_KIND[point.band]
        : last
          ? 'pending'
          : 'empty';
    const reading =
      !point.exists || point.value === null
        ? 'no reading'
        : `${formatValue(point.value)}${point.band ? `, ${words[point.band]}` : ''}`;
    return {
      date: point.date,
      kind: last && point.value !== null ? 'today' : kind,
      label: `${formatDayShort(point.date)}, ${reading}`,
      selected: last,
      disabled: !point.exists,
    };
  });
}

/** The dots for a page that counts coverage rather than bands, e.g. nights worn. */
export function coverageDays(points: readonly MetricPoint[], counted: number): ThirtyDotsDay[] {
  const filled = Math.min(counted, points.length);
  return points.map((point, index) => {
    const last = index === points.length - 1;
    const on = index >= points.length - filled;
    return {
      date: point.date,
      kind: last && on ? 'today' : on ? 'good' : 'empty',
      label: `${formatDayShort(point.date)}, ${on ? 'counted' : 'not counted'}`,
      selected: last,
      disabled: !point.exists,
    };
  });
}

export type MetricDotsProps = {
  /** Prebuilt dots for a coverage or pair strip; overrides the band dots. */
  days?: ThirtyDotsDay[];
  points?: readonly MetricPoint[];
  caption: string;
  legend: readonly MetricLegend[];
  /** Accessible name of the grid, e.g. "Steps over the last 30 days". */
  label: string;
  words?: Record<MetricBand, string>;
  formatValue?: (value: number) => string;
};

/** The app's 30-dot card under a metric page's chart. */
export function MetricDots({
  days,
  points,
  caption,
  legend,
  label,
  words,
  formatValue,
}: MetricDotsProps) {
  const resolved =
    days ?? (points && words && formatValue ? dotsFor(points, words, formatValue) : []);
  return (
    <TodayCard className="gap-2 px-3.5 py-2.5">
      <div className="flex flex-col gap-1">
        <Caption>{caption}</Caption>
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {legend.map((item) => (
            <span key={item.word} className="flex items-center gap-1 text-caption text-mut">
              <Dot kind={item.kind} size={10} />
              {item.word}
            </span>
          ))}
        </span>
      </div>
      <ThirtyDots days={resolved} label={label} legend={false} dotSize={20} />
    </TodayCard>
  );
}
