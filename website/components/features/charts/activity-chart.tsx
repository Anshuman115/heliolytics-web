'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { chartFocusClass } from '@shared/components/charts/chart-card';
import { niceMax, type ActivityPoint } from '@/components/charts/chart-preview';
import { frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { ChartContainer, type ChartConfig } from '@shared/components/ui/chart';
import { cn } from '@shared/lib/utils';

const CHART_CONFIG = {
  moderate: { label: 'Moderate', color: 'var(--df)' },
  vigorous: { label: 'Vigorous', color: 'var(--ac)' },
} satisfies ChartConfig;

/** Intensity zones: stacked moderate and vigorous minutes for seven days. */
export default function ActivityChart({ points }: { points: readonly ActivityPoint[] }) {
  const reduced = usePrefersReducedMotion();
  const max = niceMax(Math.max(...points.map((point) => point.moderate + point.vigorous), 1));

  return (
    <ChartContainer config={CHART_CONFIG} className={cn('h-full w-full', chartFocusClass)}>
      <BarChart accessibilityLayer data={points} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="tick" {...frameAxis} />
        <YAxis width={34} domain={[0, max]} ticks={[0, Math.round(max / 2), max]} {...frameAxis} />
        {frameTooltip({ unit: 'min' })}
        <Bar dataKey="moderate" name="Moderate" stackId="zones" fill="var(--color-moderate)" radius={[0, 0, 3, 3]} isAnimationActive={!reduced} />
        <Bar dataKey="vigorous" name="Vigorous" stackId="zones" fill="var(--color-vigorous)" radius={[3, 3, 0, 0]} isAnimationActive={!reduced} />
      </BarChart>
    </ChartContainer>
  );
}
