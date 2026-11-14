'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Sample } from '@/lib/api/types';
import { formatIstInstant } from '@/lib/dates';
import { AXIS_TICK, ChartCard, ChartEmpty, GRID, TOOLTIP_STYLE } from './ChartCard';

/** On-wrist skin temperature samples. Not a nightly average or core temperature. */
export function TemperatureChart({ samples }: { samples: Sample[] }) {
  const data = [...samples]
    .sort((a, b) => a.sampledAt.localeCompare(b.sampledAt))
    .map((sample) => ({ time: formatIstInstant(sample.sampledAt, 'time'), celsius: sample.value }));

  if (!data.length) return <ChartEmpty label="No on-wrist temperature samples" />;

  return (
    <ChartCard title="On-wrist skin temperature samples" meta="IST">
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#fb7185" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid {...GRID} />
          <XAxis
            dataKey="time"
            tick={{ ...AXIS_TICK, fontSize: 10 }}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis domain={['auto', 'auto']} tick={AXIS_TICK} unit=" °C" width={52} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Area type="monotone" dataKey="celsius" stroke="#fb7185" strokeWidth={2} fill="url(#tempFill)" dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
