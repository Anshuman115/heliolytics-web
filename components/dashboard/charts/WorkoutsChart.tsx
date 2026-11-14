'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Activity } from '@/lib/api/types';
import { formatDayKey } from '@/lib/dates';
import { AXIS_TICK, BAR_CURSOR, ChartCard, ChartEmpty, GRID, TOOLTIP_STYLE } from './ChartCard';

export function WorkoutsChart({ activities }: { activities: Activity[] }) {
  const byDay = new Map<string, number>();
  for (const activity of activities) {
    if (activity.kind !== 'workout') continue;
    byDay.set(activity.dayKey, (byDay.get(activity.dayKey) ?? 0) + Math.round(activity.durationSec / 60));
  }
  const data = Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dayKey, mins]) => ({ day: formatDayKey(dayKey), mins }));

  if (!data.length) return <ChartEmpty label="No recorded workout data" />;

  return (
    <ChartCard title="Workout minutes" meta="Recorded workouts only">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data}>
          <defs>
            <linearGradient id="workoutsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#30d158" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#0f9d58" stopOpacity={0.5} />
            </linearGradient>
          </defs>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="day" tick={AXIS_TICK} minTickGap={24} />
          <YAxis tick={AXIS_TICK} unit=" min" width={44} />
          <Tooltip cursor={BAR_CURSOR} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="mins" fill="url(#workoutsFill)" name="Minutes" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
