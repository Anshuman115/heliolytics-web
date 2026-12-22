'use client';

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import type { ChartConfig } from '@shared/components/ui/chart';
import type { DemoDay } from '@shared/lib/demo';
import { minutesAsleep } from '@shared/lib/store';
import { formatDayLong, formatDayShort } from '@shared/lib/format';

type Point = { date: string; tick: string; dateLabel: string; value: number | null };

const CONFIG = { value: { label: 'Asleep', color: 'var(--ac)' } } satisfies ChartConfig;

/** The range's nights as minutes asleep; a day without a session stays a gap. */
function points(days: readonly DemoDay[]): Point[] {
  return days.map((day) => ({
    date: day.date,
    tick: formatDayShort(day.date),
    dateLabel: formatDayLong(day.date),
    value: minutesAsleep(day),
  }));
}

/** Nightly time asleep (main session, naps excluded) over the selected range. */
export function SleepTrend({ days, windowEnd }: { days: readonly DemoDay[]; windowEnd: string }) {
  const reduced = usePrefersReducedMotion();
  const data = points(days);
  const rangeLabel = `${days.length} days to ${formatDayShort(windowEnd)}`;
  const known = data.filter((point): point is Point & { value: number } => point.value !== null);
  const missing = data.length - known.length;
  const values = known.map((point) => point.value);
  const summary =
    values.length === 0
      ? `Time asleep, ${rangeLabel}: no nights recorded.`
      : `Time asleep, ${rangeLabel}: from ${Math.min(...values)} to ${Math.max(...values)} min a night${
          missing > 0 ? `, ${missing} days without a recorded night` : ''
        }.`;

  return (
    <ChartFrame
      title="Time asleep"
      description={`Main session minutes asleep a night, ${rangeLabel}`}
      summary={summary}
      config={CONFIG}
      chartClassName="h-40"
    >
      <LineChart accessibilityLayer data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={days.length > 10 ? 28 : 8} {...frameAxis} />
        <YAxis
          width={34}
          domain={[0, 600]}
          ticks={[0, 120, 240, 360, 480, 600]}
          tickFormatter={(value: number) => `${value / 60}h`}
          {...frameAxis}
        />
        {frameTooltip({ unit: 'min' })}
        <Line
          dataKey="value"
          name="Asleep"
          type="monotone"
          stroke="var(--color-value)"
          strokeWidth={2}
          connectNulls={false}
          dot={{ r: 2, fill: 'var(--color-value)', stroke: 'none' }}
          activeDot={{ r: 4 }}
          isAnimationActive={!reduced}
        />
      </LineChart>
    </ChartFrame>
  );
}
