'use client';

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { chartFocusClass } from '@shared/components/charts/chart-card';
import type { TrendPoint } from '@/components/charts/chart-preview';
import { frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { ChartContainer, type ChartConfig } from '@shared/components/ui/chart';
import { cn } from '@shared/lib/utils';

const CHART_CONFIG = { value: { label: 'Sleep score', color: 'var(--ac)' } } satisfies ChartConfig;

/** The sleep score over the month. */
export default function SleepChart({ points }: { points: readonly TrendPoint[] }) {
  const reduced = usePrefersReducedMotion();

  return (
    <ChartContainer config={CHART_CONFIG} className={cn('h-full w-full', chartFocusClass)}>
      <LineChart accessibilityLayer data={points} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={28} {...frameAxis} />
        <YAxis width={34} domain={[0, 100]} ticks={[0, 50, 100]} {...frameAxis} />
        {frameTooltip({ unit: 'of 100' })}
        <Line
          dataKey="value"
          name="Sleep score"
          type="monotone"
          stroke="var(--color-value)"
          strokeWidth={2}
          dot={{ r: 2, fill: 'var(--color-value)', stroke: 'none' }}
          activeDot={{ r: 4 }}
          isAnimationActive={!reduced}
        />
      </LineChart>
    </ChartContainer>
  );
}
