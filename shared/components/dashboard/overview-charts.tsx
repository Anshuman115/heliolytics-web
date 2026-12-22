'use client';

import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import type { ChartConfig } from '@shared/components/ui/chart';
import { formatDayLong, formatDayShort } from '@shared/lib/format';
import type { HealthDay } from '@shared/lib/health/types';

type Point = { date: string; tick: string; dateLabel: string; value: number | null };

const READINESS_CONFIG = { value: { label: 'Readiness', color: 'var(--ac)' } } satisfies ChartConfig;
const STEPS_CONFIG = { value: { label: 'Steps', color: 'var(--dg)' } } satisfies ChartConfig;

function points(days: readonly HealthDay[], pick: (day: HealthDay) => number | null): Point[] {
  return days.map((day) => ({
    date: day.date,
    tick: formatDayShort(day.date),
    dateLabel: formatDayLong(day.date),
    value: pick(day),
  }));
}

function summarise(name: string, unit: string, data: readonly Point[], rangeLabel: string): string {
  const known = data.filter((point): point is Point & { value: number } => point.value !== null);
  if (known.length === 0) return `${name}, ${rangeLabel}: no values.`;
  const values = known.map((point) => point.value);
  const missing = data.length - known.length;
  return `${name}, ${rangeLabel}: from ${Math.min(...values)} to ${Math.max(...values)} ${unit}${missing > 0 ? `, ${missing} days without a value` : ''}.`;
}

/** Readiness line and steps bars over the selected window. */
export function OverviewCharts({ days, windowEnd }: { days: readonly HealthDay[]; windowEnd: string }) {
  const reduced = usePrefersReducedMotion();
  const readiness = points(days, (day) => day.readiness.score);
  const steps = points(days, (day) => day.steps);
  const rangeLabel = `${days.length} days to ${formatDayShort(windowEnd)}`;
  const tickGap = days.length > 10 ? 28 : 8;

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <ChartFrame
        title="Readiness"
        description={`Score out of 100, ${rangeLabel}`}
        summary={summarise('Readiness', 'points', readiness, rangeLabel)}
        config={READINESS_CONFIG}
        chartClassName="lg:h-36"
      >
        <LineChart accessibilityLayer data={readiness} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={tickGap} {...frameAxis} />
          <YAxis width={34} domain={[0, 100]} ticks={[0, 50, 100]} {...frameAxis} />
          {frameTooltip({ unit: 'of 100' })}
          <Line
            dataKey="value"
            name="Readiness"
            type="monotone"
            stroke="var(--color-value)"
            strokeWidth={2}
            dot={{ r: 2, fill: 'var(--color-value)', stroke: 'none' }}
            activeDot={{ r: 4 }}
            isAnimationActive={!reduced}
          />
        </LineChart>
      </ChartFrame>
      <ChartFrame
        title="Steps"
        description={`Steps a day, ${rangeLabel}`}
        summary={summarise('Steps', 'steps', steps, rangeLabel)}
        config={STEPS_CONFIG}
        chartClassName="lg:h-36"
      >
        <BarChart accessibilityLayer data={steps} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={tickGap} {...frameAxis} />
          <YAxis width={36} tickFormatter={(value: number) => (value >= 1000 ? `${value / 1000}k` : String(value))} {...frameAxis} />
          {frameTooltip({ unit: 'steps' })}
          <Bar dataKey="value" name="Steps" fill="var(--color-value)" radius={3} isAnimationActive={!reduced} />
        </BarChart>
      </ChartFrame>
    </div>
  );
}
