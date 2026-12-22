'use client';

import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { chartFocusClass } from '@shared/components/charts/chart-card';
import type { BandTrendPoint } from '@/components/charts/chart-preview';
import { frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { ChartContainer, type ChartConfig } from '@shared/components/ui/chart';
import { cn } from '@shared/lib/utils';

const CHART_CONFIG = {
  value: { label: 'HRV', color: 'var(--ac)' },
  band: { label: 'Usual range', color: 'var(--df)' },
} satisfies ChartConfig;

/** Overnight HRV against the reader's own usual range. */
export default function HeartChart({ points }: { points: readonly BandTrendPoint[] }) {
  const reduced = usePrefersReducedMotion();

  return (
    <ChartContainer config={CHART_CONFIG} className={cn('h-full w-full', chartFocusClass)}>
      <ComposedChart accessibilityLayer data={points} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={28} {...frameAxis} />
        <YAxis width={34} domain={['auto', 'auto']} {...frameAxis} />
        {frameTooltip({ unit: 'ms' })}
        <Area
          dataKey="band"
          name="Usual range"
          tooltipType="none"
          type="monotone"
          stroke="var(--df)"
          strokeOpacity={0.55}
          strokeDasharray="4 4"
          fill="var(--df)"
          fillOpacity={0.14}
          isAnimationActive={!reduced}
        />
        <Line
          dataKey="value"
          name="HRV"
          type="monotone"
          stroke="var(--ac)"
          strokeWidth={2}
          dot={{ r: 2, fill: 'var(--ac)', stroke: 'none' }}
          activeDot={{ r: 4 }}
          isAnimationActive={!reduced}
        />
      </ComposedChart>
    </ChartContainer>
  );
}
