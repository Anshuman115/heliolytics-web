'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, type BarShapeProps } from 'recharts';
import { chartFocusClass } from '@/components/charts/chart-card';
import type { ZonePoint } from '@/components/charts/chart-preview';
import { frameAxis, frameTooltip } from '@/components/charts/chart-frame';
import { usePrefersReducedMotion } from '@/components/home/hero-media';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { cn } from '@/lib/utils';

const CHART_CONFIG = { minutes: { label: 'Minutes', color: 'var(--dg)' } } satisfies ChartConfig;

const ZONE_FILL = ['var(--dg)', 'var(--df)', 'var(--ac)'] as const;

function zoneShape({ x, y, width, height, index }: BarShapeProps) {
  return <rect x={x} y={y} width={width} height={height} rx={3} fill={ZONE_FILL[index] ?? 'var(--dg)'} />;
}

/** The day's stress minutes split across the three zones. */
export default function StressChart({ points }: { points: readonly ZonePoint[] }) {
  const reduced = usePrefersReducedMotion();

  return (
    <ChartContainer config={CHART_CONFIG} className={cn('h-full w-full', chartFocusClass)}>
      <BarChart accessibilityLayer data={points} layout="vertical" margin={{ left: 0, right: 12, top: 4 }}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" domain={[0, 'dataMax']} {...frameAxis} />
        <YAxis type="category" dataKey="zone" width={62} tickLine={false} axisLine={false} tickMargin={6} />
        {frameTooltip({ unit: 'min' })}
        <Bar
          dataKey="minutes"
          name="Minutes"
          radius={3}
          minPointSize={1}
          shape={zoneShape}
          isAnimationActive={!reduced}
        />
      </BarChart>
    </ChartContainer>
  );
}
