'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayMetric } from '@/lib/api/types';
import { formatDayKey } from '@/lib/dates';
import { AXIS_TICK, BAR_CURSOR, ChartCard, ChartEmpty, GRID, TOOLTIP_STYLE } from './ChartCard';

export function SleepStagesChart({ days }: { days: DayMetric[] }) {
  const data = days
    .filter((day) => day.sleepMins !== null)
    .sort((a, b) => a.dayKey.localeCompare(b.dayKey))
    .map((day) => ({
      day: formatDayKey(day.dayKey),
      deep: day.sleepDeepMins,
      rem: day.sleepRemMins,
      light: day.sleepLightMins,
      wake: day.sleepWakeMins,
    }));

  if (!data.length) return <ChartEmpty label="No sleep stage data" />;

  return (
    <ChartCard title="Sleep stages" meta="Daily rollup totals">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="day" tick={AXIS_TICK} minTickGap={24} />
          <YAxis tick={AXIS_TICK} unit=" min" width={48} />
          <Tooltip cursor={BAR_CURSOR} contentStyle={TOOLTIP_STYLE} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="deep" stackId="s" fill="#6366f1" name="Deep" />
          <Bar dataKey="rem" stackId="s" fill="#a78bfa" name="REM" />
          <Bar dataKey="light" stackId="s" fill="#38bdf8" name="Light" />
          <Bar dataKey="wake" stackId="s" fill="#94a3b8" name="Wake" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
