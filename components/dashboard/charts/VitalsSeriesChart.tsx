'use client';

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SeriesMetric, SeriesSample } from '@/lib/api/types';
import { enumerateDayKeys, formatDayKey } from '@/lib/dates';
import { dailySeriesMeans, SPO2_MIN_SAMPLES, type DailySeriesMean } from '../model';
import { AXIS_TICK, ChartCard, ChartEmpty, GRID, TOOLTIP_STYLE } from './ChartCard';

const SMALL_TICK = { ...AXIS_TICK, fontSize: 10 };

const METRIC_DISPLAY: Record<
  SeriesMetric,
  { label: string; unit: string; color: string; minimumSamples: number; note: string }
> = {
  hrv: { label: 'HRV', unit: 'ms', color: '#a78bfa', minimumSamples: 1, note: 'Daily mean RMSSD' },
  stress: { label: 'Stress', unit: 'score', color: '#f97316', minimumSamples: 1, note: 'Daily mean stress score' },
  resp: { label: 'Respiration rate', unit: 'breaths/min', color: '#38bdf8', minimumSamples: 1, note: 'Daily mean breaths per minute' },
  spo2: {
    label: 'SpO\u2082',
    unit: '%',
    color: '#34d399',
    minimumSamples: SPO2_MIN_SAMPLES,
    note: `Daily mean, ${SPO2_MIN_SAMPLES} samples minimum`,
  },
};

/** One chart per metric so units are never mixed on one axis; missing days stay gaps. */
export function VitalsSeriesChart({ samples }: { samples: SeriesSample[] }) {
  const means = dailySeriesMeans(samples);

  if (means.length === 0) return <ChartEmpty label="No vitals series data" />;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(Object.keys(METRIC_DISPLAY) as SeriesMetric[]).map((metric) => (
        <MetricChart key={metric} metric={metric} means={means} />
      ))}
    </div>
  );
}

function MetricChart({ metric, means }: { metric: SeriesMetric; means: DailySeriesMean[] }) {
  const spec = METRIC_DISPLAY[metric];
  const rows = means.filter((row) => row.metric === metric && row.count >= spec.minimumSamples);

  if (rows.length === 0) return <ChartEmpty label={`No ${spec.label} data`} />;

  const byDay = new Map(rows.map((row) => [row.dayKey, row.value]));
  const data = enumerateDayKeys(rows[0].dayKey, rows[rows.length - 1].dayKey).map((dayKey) => ({
    day: formatDayKey(dayKey),
    value: byDay.get(dayKey) ?? null,
  }));

  return (
    <ChartCard title={spec.label} meta={spec.unit}>
      <ResponsiveContainer width="100%" height={150}>
        <LineChart data={data}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="day" tick={SMALL_TICK} minTickGap={24} />
          <YAxis tick={SMALL_TICK} width={40} domain={['auto', 'auto']} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Line
            type="monotone"
            dataKey="value"
            name={`${spec.label} (${spec.unit})`}
            stroke={spec.color}
            dot={false}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
      <p className="mt-2 text-xs text-slate-500">{spec.note}. Missing days are not joined.</p>
    </ChartCard>
  );
}
