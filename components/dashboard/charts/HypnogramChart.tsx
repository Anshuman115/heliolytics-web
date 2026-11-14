'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SleepStage } from '@/lib/api/types';
import { formatIstInstant } from '@/lib/dates';
import { AXIS_TICK, ChartCard, ChartEmpty, GRID, TOOLTIP_STYLE } from './ChartCard';

const LEVEL: Record<SleepStage['type'], number> = { 7: 3, 8: 2, 4: 1, 5: 0 };
const LABELS = ['Deep', 'Light', 'REM', 'Awake'];

type Point = { at: number; level: number | null };

const formatAt = (value: number) => formatIstInstant(new Date(value).toISOString(), 'time');

/**
 * Stored stages only. Spans are end-exclusive, the final end is shown, and a
 * gap between stored stages is a break rather than a guessed stage.
 */
export function HypnogramChart({ stages }: { stages: SleepStage[] }) {
  const sorted = [...stages].sort((a, b) => a.start.localeCompare(b.start));
  const points: Point[] = [];
  let previousEnd: number | null = null;

  for (const stage of sorted) {
    const start = new Date(stage.start).getTime();
    const end = new Date(stage.end).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    if (previousEnd !== null && start > previousEnd) points.push({ at: previousEnd, level: null });
    points.push({ at: start, level: LEVEL[stage.type] });
    points.push({ at: end, level: LEVEL[stage.type] });
    previousEnd = end;
  }

  if (points.length === 0) return <ChartEmpty label="No sleep stage timeline" />;

  return (
    <ChartCard
      title="Sleep stages (hypnogram)"
      meta={`${formatIstInstant(sorted[0].start, 'time')} to ${formatIstInstant(sorted[sorted.length - 1].end, 'time')}`}
    >
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={points} margin={{ left: 8, right: 8 }}>
          <defs>
            <linearGradient id="hypFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c8cff" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#7c8cff" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid {...GRID} />
          <XAxis
            dataKey="at"
            type="number"
            domain={['dataMin', 'dataMax']}
            tick={AXIS_TICK}
            minTickGap={40}
            tickFormatter={formatAt}
          />
          <YAxis
            type="number"
            domain={[0, 3]}
            ticks={[0, 1, 2, 3]}
            tickFormatter={(value: number) => LABELS[value] ?? ''}
            tick={AXIS_TICK}
            width={52}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(value) => formatAt(Number(value))}
            formatter={(value) => LABELS[Number(value)] ?? ''}
          />
          <Area type="stepAfter" dataKey="level" stroke="#8b9bff" strokeWidth={2} fill="url(#hypFill)" dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
