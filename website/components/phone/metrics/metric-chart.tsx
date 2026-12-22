'use client';

import { Area, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameTooltip } from '@shared/components/charts/chart-frame';
import type { ChartConfig } from '@shared/components/ui/chart';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { formatDayLong, formatDayShort } from '@shared/lib/format';
import type { MetricPoint } from './series';

export type MetricSeries = {
  /** Data key in the chart, `value` for the first series. */
  key: string;
  label: string;
  color: string;
  points: readonly MetricPoint[];
};

export type MetricChartProps = {
  title: string;
  /** Unit shown in the tooltip; the second series of Compare has its own. */
  unit?: string;
  series: readonly [MetricSeries] | readonly [MetricSeries, MetricSeries];
};

/** One chart frame for every metric page; the page never draws its own chart chrome. */
export function MetricChart({ title, unit, series }: MetricChartProps) {
  const reduced = usePrefersReducedMotion();
  const dates = series[0].points.map((point) => point.date);
  const values = series.map(
    (entry) => new Map(entry.points.map((point) => [point.date, point.value] as const)),
  );
  const data = dates.map((date) => {
    const row: Record<string, string | number | null> = {
      date,
      tick: formatDayShort(date),
      dateLabel: formatDayLong(date),
    };
    series.forEach((entry, index) => {
      row[entry.key] = values[index]?.get(date) ?? null;
    });
    return row;
  });

  const known = series[0].points
    .map((point) => point.value)
    .filter((value): value is number => value !== null);
  const second = series[1];
  const secondKnown = second
    ? second.points.map((point) => point.value).filter((value): value is number => value !== null)
    : [];
  const summary =
    known.length === 0
      ? `${title}: no readings in the last 30 days.`
      : `${title} over the last 30 days: ${known.length} readings from ${Math.min(...known)} to ${Math.max(
          ...known,
        )}${unit ? ` ${unit}` : ''}${
          secondKnown.length > 0 ? `, against ${secondKnown.length} of the second metric` : ''
        }.`;

  const config = Object.fromEntries(
    series.map((entry) => [entry.key, { label: entry.label, color: entry.color }]),
  ) as ChartConfig;

  const [first] = series;

  return (
    <ChartFrame
      title={title}
      summary={summary}
      config={config}
      className="gap-2 rounded-card p-3"
      chartClassName="h-24"
    >
      <ComposedChart accessibilityLayer data={data} margin={{ left: 0, right: 2, top: 4, bottom: 0 }}>
        <XAxis dataKey="tick" hide />
        <YAxis
          yAxisId="a"
          hide
          domain={[
            (min: number) => min - Math.max(0.5, Math.abs(min) * 0.08),
            (max: number) => max + Math.max(0.5, Math.abs(max) * 0.08),
          ]}
        />
        {second && (
          <YAxis
            yAxisId="b"
            hide
            domain={[
              (min: number) => min - Math.max(0.5, Math.abs(min) * 0.08),
              (max: number) => max + Math.max(0.5, Math.abs(max) * 0.08),
            ]}
          />
        )}
        {frameTooltip({ unit })}
        <Area
          yAxisId="a"
          dataKey={first.key}
          name={first.label}
          type="monotone"
          stroke={`var(--color-${first.key})`}
          strokeWidth={2}
          fill={`var(--color-${first.key})`}
          fillOpacity={0.16}
          connectNulls={false}
          dot={{ r: 2.2, strokeWidth: 0, fill: `var(--color-${first.key})` }}
          activeDot={{ r: 3.5 }}
          isAnimationActive={!reduced}
        />
        {second && (
          <Line
            yAxisId="b"
            dataKey={second.key}
            name={second.label}
            type="monotone"
            stroke={`var(--color-${second.key})`}
            strokeWidth={2}
            strokeDasharray="4 3"
            dot={false}
            connectNulls={false}
            isAnimationActive={!reduced}
          />
        )}
      </ComposedChart>
    </ChartFrame>
  );
}
