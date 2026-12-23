'use client';

import { Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import type { ChartConfig } from '@shared/components/ui/chart';
import type { TrendsValue } from '@/lib/views';
import { clockTime, formatDayLong, formatDayShort } from '@shared/lib/format';
import { PERIOD_NAME, trendCoverage, trendValue } from './format';

type ChartPoint = { date: string; tick: string; dateLabel: string; value: number | null };

function points(value: TrendsValue): ChartPoint[] {
  const clock = value.period === 'day' && (value.metric === 'heartRate' || value.metric === 'avgHr');
  return value.points.map((point) => {
    if (clock) {
      const day = point.date.slice(0, 10);
      return {
        date: point.date,
        tick: clockTime(point.date),
        dateLabel: `${formatDayLong(day)}, ${clockTime(point.date)}`,
        value: point.value,
      };
    }
    return {
      date: point.date,
      tick: formatDayShort(point.date),
      dateLabel:
        value.period === 'year'
          ? `Week of ${formatDayShort(point.date)}`
          : value.period === 'sixMonths'
            ? `15 days from ${formatDayShort(point.date)}`
            : formatDayLong(point.date),
      value: point.value,
    };
  });
}

/**
 * The selected metric over the selected period, in the shared chart frame.
 * The frame's Recharts accessibility layer makes every point reachable with
 * the arrow keys, and the tooltip names its date and reading.
 */
export function TrendChart({ value }: { value: TrendsValue }) {
  const reduced = usePrefersReducedMotion();
  const data = points(value);
  const known = data.filter((point): point is ChartPoint & { value: number } => point.value !== null);
  const missing = data.length - known.length;
  const { summary } = value;
  const unit = value.unit;
  const summaryText =
    known.length === 0
      ? `${value.label}, ${PERIOD_NAME[value.period]}: no readings.`
      : `${value.label}, ${PERIOD_NAME[value.period]}: ${trendCoverage(value)}, average ${trendValue(value.metric, summary.average)}${unit ? ` ${unit}` : ''}, lowest ${trendValue(value.metric, summary.min)}, highest ${trendValue(value.metric, summary.max)}${missing > 0 ? `, ${missing} ${missing === 1 ? 'point' : 'points'} without a reading` : ''}.`;
  const config = { value: { label: value.label, color: 'var(--ac)' } } satisfies ChartConfig;
  const range = `${formatDayShort(value.from)} – ${formatDayShort(value.to)}`;

  return (
    <ChartFrame
      title={value.label}
      description={`${PERIOD_NAME[value.period]} · ${range}`}
      summary={summaryText}
      config={config}
      className="gap-2 p-3.5"
      chartClassName="h-44"
    >
      <LineChart accessibilityLayer data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={data.length > 12 ? 30 : 8} {...frameAxis} />
        <YAxis width={34} {...frameAxis} />
        {frameTooltip({ unit })}
        <Line
          dataKey="value"
          name={value.label}
          type="monotone"
          stroke="var(--color-value)"
          strokeWidth={2}
          connectNulls={false}
          dot={data.length <= 32 ? { r: 2, fill: 'var(--color-value)', stroke: 'none' } : false}
          activeDot={{ r: 4 }}
          isAnimationActive={!reduced}
        />
      </LineChart>
    </ChartFrame>
  );
}
