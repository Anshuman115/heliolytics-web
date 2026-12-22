'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import type { ChartConfig } from '@shared/components/ui/chart';
import type { DemoDay } from '@shared/lib/demo';
import { formatDayLong, formatDayShort } from '@shared/lib/format';

type Point = { date: string; tick: string; dateLabel: string; value: number | null };

const CONFIG = { value: { label: 'Workout', color: 'var(--ac)' } } satisfies ChartConfig;

/** Recorded workout minutes a day; a day without a record stays a gap, a workout-free day is 0. */
function points(days: readonly DemoDay[]): Point[] {
  return days.map((day) => ({
    date: day.date,
    tick: formatDayShort(day.date),
    dateLabel: formatDayLong(day.date),
    value:
      day.steps === null && day.sleep.main === null
        ? null
        : day.workouts.reduce((sum, workout) => sum + workout.durationMin, 0),
  }));
}

/** Recorded workout duration only; automatic movement and daily burn are not charted here. */
export function ActivityChart({ days, windowEnd }: { days: readonly DemoDay[]; windowEnd: string }) {
  const reduced = usePrefersReducedMotion();
  const data = points(days);
  const rangeLabel = `${days.length} days to ${formatDayShort(windowEnd)}`;
  const known = data.filter((point): point is Point & { value: number } => point.value !== null);
  const missing = data.length - known.length;
  const values = known.map((point) => point.value);
  const summary =
    values.length === 0
      ? `Recorded workout duration, ${rangeLabel}: no days recorded.`
      : `Recorded workout duration, ${rangeLabel}: from ${Math.min(...values)} to ${Math.max(...values)} min a day${
          missing > 0 ? `, ${missing} days without a record` : ''
        }. Automatic movement is not included.`;

  return (
    <ChartFrame
      title="Workout duration"
      description={`Recorded workout minutes a day, ${rangeLabel}`}
      summary={summary}
      config={CONFIG}
      chartClassName="h-40"
    >
      <BarChart accessibilityLayer data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={days.length > 10 ? 28 : 8} {...frameAxis} />
        <YAxis width={34} {...frameAxis} />
        {frameTooltip({ unit: 'min' })}
        <Bar dataKey="value" name="Workout" fill="var(--color-value)" radius={3} maxBarSize={36} isAnimationActive={!reduced} />
      </BarChart>
    </ChartFrame>
  );
}
