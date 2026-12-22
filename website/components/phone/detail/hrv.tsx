'use client';

import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, ChevronRight, ChevronsUpDown } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ReferenceArea, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import { Dot, type DotKind } from '@shared/components/dots/dot';
import type { ChartConfig } from '@shared/components/ui/chart';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { addDays, type DemoDataset } from '@shared/lib/demo';
import { demoActions, useDemoDataset } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { sleepScoreView, trendsView, yourNormalView } from '@/lib/views';
import { nightVitalsView } from '@/lib/views/day/night-vitals';
import { formatDayLong, formatDayShort } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, Card, DetailFrame, EmptyBox } from './common';

const CHART_CONFIG = { value: { label: 'HRV', color: 'var(--ink)' } } satisfies ChartConfig;
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const PERIODS = ['Day', 'W', 'M', '6M', 'Y'];
const PERIOD_IDS = ['day', 'week', 'month', 'sixMonths', 'year'] as const;

type StripDay = { date: string; hrv: number | null; kind: DotKind; spoken: string };

type RelatedRow = {
  id: string;
  params: Record<string, string>;
  label: string;
  value: string;
  unit: string;
  kind: DotKind;
};

function stripDays(dataset: DemoDataset): StripDay[] {
  return Array.from({ length: 7 }, (_, offset) => {
    const date = addDays(dataset.anchor, offset - 6);
    const record = dayAt(dataset.days, date);
    const readiness = record?.readiness;
    const kind: DotKind =
      readiness?.band ?? (readiness?.status === 'pending' ? 'pending' : readiness ? 'empty' : 'empty');
    const hrv = record?.hrv ?? null;
    return {
      date,
      hrv,
      kind,
      spoken: `${formatDayLong(date)}, HRV ${hrv === null ? 'no reading' : `${Math.round(hrv)} ms`}`,
    };
  });
}


/** The seven-day strip: the only day navigation inside the app's detail screens. */
function WeekStrip({
  days,
  selected,
  latest,
  onSelect,
}: {
  days: readonly StripDay[];
  selected: string;
  latest: string;
  onSelect: (date: string) => void;
}) {
  return (
    <div className="flex gap-1" role="group" aria-label="HRV week">
      {days.map((entry) => {
        const isToday = entry.date === latest;
        const isSelected = entry.date === selected;
        return (
          <button
            key={entry.date}
            type="button"
            aria-label={entry.spoken}
            aria-pressed={isSelected}
            onClick={() => onSelect(entry.date)}
            className="flex flex-1 flex-col items-center gap-1 outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <span className="text-caption font-medium text-mut">
              {WEEKDAYS[new Date(`${entry.date}T00:00:00Z`).getUTCDay()]}
            </span>
            <span
              className={`flex size-9 items-center justify-center rounded-pill text-body font-bold ${
                isSelected
                  ? isToday
                    ? 'bg-ac text-onac'
                    : 'bg-ink text-bg'
                  : `bg-well text-ink ${isToday ? 'ring-2 ring-acx' : ''}`
              }`}
            >
              {Number(entry.date.slice(8, 10))}
            </span>
            <Dot kind={entry.kind} size={8} />
          </button>
        );
      })}
    </div>
  );
}

export type HrvScreenProps = { day: string; onBack: (() => void) | null };

/** HRV: the night's reading, its usual band and the seven-night trend, plus related metrics. */
export function HrvScreen({ day, onBack }: HrvScreenProps) {
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();
  const [selected, setSelected] = useState(day);
  const days = stripDays(dataset);
  const latest = dataset.anchor;
  const record = dayAt(dataset.days, selected);
  const reading = record?.hrv ?? null;
  const normal = yourNormalView(dataset, selected);
  const signal = normal.status === 'ok' ? normal.value.signals.find((entry) => entry.id === 'hrv') : undefined;
  const trend = trendsView(dataset, selected, 'hrv', 'week');
  const trendValue = trend.status === 'ok' ? trend.value : null;
  const sleepScore = sleepScoreView(dataset, selected);
  const vitals = nightVitalsView(dataset, selected);
  const readiness = record?.readiness;
  const push = (id: string, params?: Record<string, string>) => demoActions.phonePush({ id, params });

  const zone = signal?.zone ?? null;
  const ChipIcon = zone === 'normal' ? Check : zone === 'high' ? ArrowUpRight : zone === 'low' ? ArrowDownRight : null;
  const chipWord = zone === 'normal' ? 'Normal' : zone === 'high' ? 'Above' : zone === 'low' ? 'Low' : 'No reading';
  const average = trendValue?.summary.average ?? null;
  const todayValue = trendValue?.summary.today ?? null;
  const vsNormal = todayValue !== null && average !== null ? Math.round(todayValue - average) : null;

  const points =
    trendValue?.points.map((point) => ({
      date: point.date,
      label: formatDayShort(point.date),
      value: point.value,
    })) ?? [];
  const known = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  const low = signal?.low ?? null;
  const high = signal?.high ?? null;
  const rawFloor = Math.floor(Math.min(...known, low ?? Infinity, high ?? Infinity) / 5) * 5;
  const rawCeiling = Math.ceil(Math.max(...known, low ?? -Infinity, high ?? -Infinity) / 5) * 5;
  const floor = Number.isFinite(rawFloor) ? rawFloor : 0;
  const ceiling = Number.isFinite(rawCeiling) && rawCeiling > floor ? rawCeiling : floor + 10;

  return (
    <DetailFrame
      day={selected}
      title="HRV"
      onBack={onBack}
      actions={
        <span aria-hidden className="flex size-8 items-center justify-center rounded-xl bg-card text-mut">
          <ChevronsUpDown className="size-4" />
        </span>
      }
    >
      <div className="rounded-card bg-card px-2 py-2">
        <WeekStrip days={days} selected={selected} latest={latest} onSelect={setSelected} />
      </div>

      <div className="flex h-10 items-center gap-1 rounded-tile bg-well p-1">
        {PERIODS.map((label, index) => (
          <button
            key={label}
            type="button"
            aria-pressed={index === 0}
            onClick={() =>
              index === 0 ? setSelected(selected) : push('trends', { metric: 'hrv', day: selected, period: PERIOD_IDS[index]! })
            }
            className={`h-8 flex-1 rounded-md text-body font-bold outline-none focus-visible:ring-2 focus-visible:ring-ac ${
              index === 0 ? 'bg-ink text-card' : 'text-mut'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Card data-region="key-stats" className="gap-2 px-5 py-4">
        <Caption>{`HRV · ${selected === latest ? 'Last night' : formatDayLong(selected).toUpperCase()}`}</Caption>
        <div className="flex items-end justify-between gap-2">
          <span className="flex items-end gap-1.5">
            {reading === null ? (
              <span className="text-display leading-none font-bold tracking-hero text-dim">—</span>
            ) : (
              <PhoneNumber
                value={String(Math.round(reading))}
                fontSize={86}
                label={`HRV ${Math.round(reading)} ms`}
                className="text-display leading-none font-bold tracking-hero text-ink"
              />
            )}
            <span className="pb-2 text-value font-medium text-mut">ms</span>
          </span>
          <span
            className={`inline-flex h-9 items-center gap-1 rounded-button px-3 text-caption font-bold ${
              zone === 'normal' ? 'bg-ac text-onac' : 'bg-well text-ink'
            }`}
          >
            {ChipIcon ? <ChipIcon aria-hidden className="size-3.5" /> : null}
            {chipWord}
          </span>
        </div>
        {signal && signal.low !== null && signal.high !== null ? (
          <p className="text-caption text-mut">{`Your normal ${Math.round(signal.low)}–${Math.round(signal.high)} ms`}</p>
        ) : null}
      </Card>

      {trendValue !== null && known.length > 0 ? (
        <div data-region="hrv-chart">
          <ChartFrame
            title="Seven nights"
            description={`HRV to ${formatDayShort(selected)}${low !== null && high !== null ? `, usual band ${Math.round(low)}–${Math.round(high)}` : ''}`}
            summary={`HRV for the seven nights to ${formatDayLong(selected)}: ${known.length} readings, from ${Math.min(...known)} to ${Math.max(...known)} ms.`}
            config={CHART_CONFIG}
            className="px-4 py-3.5"
            chartClassName="h-32"
          >
            <LineChart accessibilityLayer data={points} margin={{ left: 0, right: 6, top: 6 }}>
              <CartesianGrid vertical={false} />
              {low !== null && high !== null ? (
                <ReferenceArea y1={low} y2={high} fill="var(--well)" fillOpacity={1} stroke="none" />
              ) : null}
              <XAxis dataKey="label" interval="preserveStartEnd" minTickGap={12} {...frameAxis} />
              <YAxis
                width={30}
                domain={[floor, ceiling]}
                ticks={[floor, Math.round((floor + ceiling) / 2), ceiling]}
                {...frameAxis}
              />
              {frameTooltip({ unit: 'ms', dateKey: 'label' })}
              <Line
                dataKey="value"
                name="HRV"
                type="monotone"
                stroke="var(--color-value)"
                strokeWidth={2}
                connectNulls={false}
                dot={{ r: 2, fill: 'var(--color-value)', stroke: 'none' }}
                activeDot={{ r: 4 }}
                isAnimationActive={!reduced}
              />
            </LineChart>
          </ChartFrame>
        </div>
      ) : (
        <Card className="gap-2 px-4 py-3.5">
          <Caption>Seven nights</Caption>
          <EmptyBox className="min-h-[72px]">
            <p className="text-caption text-dim">No reading this night</p>
          </EmptyBox>
        </Card>
      )}

      <div className="grid grid-cols-3 gap-2">
        {[
          {
            label: 'Your normal',
            content:
              signal && signal.low !== null && signal.high !== null ? (
                <span className="flex items-baseline gap-0.5">
                  <PhoneNumber
                    value={String(Math.round(signal.low))}
                    fontSize={19}
                    label={`Your normal starts at ${Math.round(signal.low)}`}
                    className="text-value leading-none font-bold"
                  />
                  <span>–</span>
                  <PhoneNumber
                    value={String(Math.round(signal.high))}
                    fontSize={19}
                    label={`Your normal ends at ${Math.round(signal.high)}`}
                    className="text-value leading-none font-bold"
                  />
                </span>
              ) : (
                '—'
              ),
          },
          {
            label: '7-night avg',
            content:
              average === null ? (
                '—'
              ) : (
                <PhoneNumber
                  value={String(Math.round(average))}
                  fontSize={19}
                  label={`7-night average ${Math.round(average)}`}
                  className="text-value leading-none font-bold"
                />
              ),
          },
          {
            label: 'vs normal',
            content:
              vsNormal === null ? (
                '—'
              ) : (
                <span className="flex items-baseline gap-0.5">
                  <span>{vsNormal > 0 ? '+' : vsNormal < 0 ? '−' : '+'}</span>
                  <PhoneNumber
                    value={String(Math.abs(vsNormal))}
                    fontSize={19}
                    label={`${vsNormal >= 0 ? 'plus' : 'minus'} ${Math.abs(vsNormal)} against the 7-night average`}
                    className="text-value leading-none font-bold"
                  />
                </span>
              ),
          },
        ].map((tile) => (
          <div key={tile.label} className="flex h-[58px] flex-col justify-center gap-1 rounded-tile bg-well px-2">
            <span className="truncate text-caption text-mut">{tile.label}</span>
            <span className="flex items-baseline text-value leading-none font-bold text-ink">{tile.content}</span>
          </div>
        ))}
      </div>

      <Card className="gap-0 px-4 py-1">
        <div className="py-2">
          <Caption>Related</Caption>
        </div>
        {([
          {
            id: 'trends',
            params: { metric: 'rhr', day: selected },
            label: 'Resting HR',
            value: vitals.status === 'ok' && vitals.value.restingHr !== null ? String(Math.round(vitals.value.restingHr)) : '—',
            unit: 'bpm',
            kind: (normal.status === 'ok'
              ? normal.value.signals.find((entry) => entry.id === 'rhr')?.zone === 'low'
                ? 'low'
                : normal.value.signals.find((entry) => entry.id === 'rhr')?.zone === 'high'
                  ? 'fair'
                  : 'good'
              : 'empty') as DotKind,
          },
          {
            id: 'recovery',
            params: { day: selected },
            label: 'Recovery',
            value: readiness?.score === null || readiness?.score === undefined ? '—' : String(readiness.score),
            unit: '',
            kind: (readiness?.band ?? 'empty') as DotKind,
          },
          {
            id: 'night',
            params: { day: selected },
            label: 'Sleep',
            value: sleepScore.status === 'ok' ? String(sleepScore.value.score) : '—',
            unit: '',
            kind: (sleepScore.status === 'ok' ? sleepScore.value.band : 'empty') as DotKind,
          },
        ] as RelatedRow[]).map((row, index) => (
          <button
            key={row.label}
            type="button"
            onClick={() => push(row.id, row.params)}
            className={`flex min-h-10 items-center gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac ${
              index > 0 ? 'border-t border-line' : ''
            }`}
          >
            <Dot kind={row.kind} size={10} />
            <span className="flex-1 text-body-lg text-ink">{row.label}</span>
            <span className="text-title font-bold text-ink">{row.value}</span>
            {row.unit ? <span className="text-caption text-mut">{row.unit}</span> : null}
            <ChevronRight aria-hidden className="size-4 text-mut" />
          </button>
        ))}
      </Card>
    </DetailFrame>
  );
}
