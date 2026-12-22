'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayMetric } from '@/lib/api/types';
import { formatDayKey } from '@/lib/dates';
import { AXIS_TICK, BAR_CURSOR, ChartCard, ChartEmpty, GRID, TOOLTIP_STYLE } from './ChartCard';

export function StepsChart({ days }: { days: DayMetric[] }) {
  const data = [...days]
    .sort((a, b) => a.dayKey.localeCompare(b.dayKey))
    .map((day) => ({ day: formatDayKey(day.dayKey), steps: day.steps }));

  if (!data.some((row) => row.steps !== null)) return <ChartEmpty label="No step data" />;

  return (
    <ChartCard title="Steps trend">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data}>
          <defs>
            <linearGradient id="stepsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64d2ff" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#0a84ff" stopOpacity={0.55} />
            </linearGradient>
          </defs>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="day" tick={AXIS_TICK} minTickGap={24} />
          <YAxis tick={AXIS_TICK} width={44} />
          <Tooltip cursor={BAR_CURSOR} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="steps" fill="url(#stepsFill)" name="Steps" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
