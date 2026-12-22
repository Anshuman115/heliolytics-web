'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Sample } from '@/lib/api/types';
import { formatDayKey, formatIstInstant } from '@/lib/dates';
import { AXIS_TICK, ChartCard, ChartEmpty, GRID, TOOLTIP_STYLE } from './ChartCard';

/** Continuous heart rate for the selected IST day from measured 0x01 samples. */
export function HeartRateChart({ dayKey, samples }: { dayKey: string | null; samples: Sample[] }) {
  const data = [...samples]
    .sort((a, b) => a.sampledAt.localeCompare(b.sampledAt))
    .map((sample) => ({ time: formatIstInstant(sample.sampledAt, 'time'), bpm: sample.value }));

  if (!data.length) return <ChartEmpty label="No continuous HR data" />;

  return (
    <ChartCard title="Heart rate" meta={dayKey === null ? 'IST' : `${formatDayKey(dayKey, 'long')} IST`}>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="hrFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff453a" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#ff453a" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="time" tick={AXIS_TICK} minTickGap={48} />
          <YAxis tick={AXIS_TICK} unit=" bpm" width={52} domain={[40, 'dataMax + 10']} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Area type="monotone" dataKey="bpm" stroke="#ff453a" strokeWidth={2} fill="url(#hrFill)" dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
