'use client';

import { Activity, CalendarDays } from 'lucide-react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import type { ChartConfig } from '@shared/components/ui/chart';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import type { DemoDataset } from '@shared/lib/demo';
import { stressZone } from '@shared/lib/demo';
import { clockAt, count, decimal, formatDayLong } from '@shared/lib/format';
import { demoActions, useDemoDataset } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { energyView, stressView, yourNormalView } from '@/lib/views';
import { nightVitalsView } from '@/lib/views/day/night-vitals';
import { PhoneNumber } from '../phone-number';
import { Caption, Card, DetailFrame, EmptyBox, HandNote, SectionHead } from './common';

const HEART_CONFIG = { value: { label: 'Heart rate', color: 'var(--dg)' } } satisfies ChartConfig;

type TileTone = 'normal' | 'accent' | 'missing';

type VitalEntry = {
  label: string;
  /** Null when the day has no reading for it. */
  value: number | null;
  text: string;
  /** A sign the numeral cannot carry through dot digits, e.g. the temperature's. */
  prefix?: string;
  unit?: string;
  caption: string;
  tone: TileTone;
};

/** One vital: label, bold value with its unit, and the caption under it. */
function VitalTile({
  label,
  value,
  prefix,
  unit,
  caption,
  tone,
}: {
  label: string;
  value: string;
  prefix?: string;
  unit?: string;
  caption: string;
  tone: TileTone;
}) {
  return (
    <div
      className={`flex min-h-[74px] min-w-0 flex-col gap-1 rounded-xl px-2 py-2 ${
        tone === 'missing' ? 'border border-df text-dim' : tone === 'accent' ? 'bg-ac text-onac' : 'bg-well'
      }`}
    >
      <span className={`text-caption leading-none ${tone === 'accent' ? 'text-onac' : tone === 'missing' ? 'text-dim' : 'text-mut'}`}>
        {label}
      </span>
      <span className="flex items-baseline gap-0.5 text-value leading-none font-bold">
        {prefix ? <span>{prefix}</span> : null}
        {value === '—' ? (
          value
        ) : (
          <PhoneNumber value={value} fontSize={19} label={`${label} ${prefix ?? ''}${value}${unit ?? ''}`} className="text-value leading-none font-bold" />
        )}
        {unit ? <span className="text-caption font-medium">{unit}</span> : null}
      </span>
      <span className={`mt-auto truncate text-caption leading-none ${tone === 'accent' ? 'text-onac' : 'text-dim'}`}>
        {caption}
      </span>
    </div>
  );
}

type Point = { minute: number; label: string; value: number };

function MinuteChart({ points, reduced }: { points: readonly Point[]; reduced: boolean }) {
  const values = points.map((point) => point.value);
  const low = Math.floor(Math.min(...values) / 10) * 10;
  const high = Math.ceil(Math.max(...values) / 10) * 10;
  return (
    <LineChart accessibilityLayer data={points as Point[]} margin={{ left: 0, right: 6, top: 6 }}>
      <CartesianGrid vertical={false} />
      <XAxis
        dataKey="minute"
        type="number"
        domain={[0, 1440]}
        ticks={[0, 360, 720, 1080, 1380]}
        tickFormatter={(minute: number) => String(Math.floor(minute / 60)).padStart(2, '0')}
        {...frameAxis}
      />
      <YAxis width={28} domain={[low, high]} {...frameAxis} />
      {frameTooltip({ unit: 'bpm', dateKey: 'label' })}
      <Line
        dataKey="value"
        name="Heart rate"
        type="monotone"
        stroke="var(--color-value)"
        strokeWidth={2}
        dot={false}
        isAnimationActive={!reduced}
      />
    </LineChart>
  );
}

/** The six vitals in the app's order, each against the user's own usual band. */
function vitalsFor(dataset: DemoDataset, day: string) {
  const record = dayAt(dataset.days, day);
  const vitals = nightVitalsView(dataset, day);
  const opened = vitals.status === 'ok' ? vitals.value : null;
  const normal = yourNormalView(dataset, day);
  const band = normal.status === 'ok' ? normal.value : null;
  const zoneOf = (id: 'hrv' | 'rhr' | 'breath' | 'temp'): 'low' | 'normal' | 'high' | null =>
    band?.signals.find((signal) => signal.id === id)?.zone ?? null;
  const building = normal.status === 'insufficient';
  const stress = stressView(dataset, day);
  const stressValue = stress.status === 'ok' ? stress.value : null;
  const zone = stressValue === null ? null : stressZone(stressValue.average);
  const zoneWord = zone === null ? null : zone === 'low' ? 'Low' : zone === 'medium' ? 'Medium' : 'High';

  const deviation = record?.skinTemperature.deviation ?? null;

  const rows: Omit<VitalEntry, 'tone' | 'caption'>[] = [
    { label: 'Breath', value: record?.respiration ?? null, text: decimal(record?.respiration, 1), unit: 'rpm' },
    { label: 'SpO2', value: opened?.spo2.value ?? null, text: decimal(opened?.spo2.value), unit: '%' },
    { label: 'RHR', value: opened?.restingHr ?? null, text: decimal(opened?.restingHr), unit: 'bpm' },
    { label: 'HRV', value: opened?.hrv ?? null, text: decimal(opened?.hrv), unit: 'ms' },
    {
      label: 'Temp',
      value: deviation,
      text: deviation === null ? '—' : Math.abs(deviation).toFixed(1),
      prefix: deviation === null ? undefined : deviation > 0 ? '+' : deviation < 0 ? '−' : '',
      unit: '°',
    },
    { label: 'Stress', value: stressValue?.average ?? null, text: decimal(stressValue?.average) },
  ];

  const banded = (label: string) => label === 'Breath' || label === 'RHR' || label === 'HRV' || label === 'Temp';

  const entries: VitalEntry[] = rows.map((row) => {
    const zoneFor = banded(row.label)
      ? zoneOf(row.label === 'Breath' ? 'breath' : row.label === 'RHR' ? 'rhr' : row.label === 'HRV' ? 'hrv' : 'temp')
      : null;
    const tone: TileTone =
      row.value === null
        ? 'missing'
        : zoneFor === 'low' || zoneFor === 'high' || row.label === 'Stress'
          ? 'accent'
          : banded(row.label) && zoneFor === null
            ? 'missing'
            : 'normal';
    const caption =
      row.label === 'Stress'
        ? zoneWord === null
          ? 'no reading'
          : `${zoneWord} · open`
        : row.value === null
          ? 'no reading'
          : zoneFor === 'low'
            ? 'low'
            : zoneFor === 'high'
              ? 'high'
              : zoneFor === 'normal'
                ? 'within'
                : building
                  ? 'baseline'
                  : '';
    return { ...row, tone, caption };
  });

  return {
    entries,
    band,
    baseline: normal.status === 'insufficient' ? { nights: normal.have, of: normal.needed } : null,
    readings: { hrv: opened?.hrv ?? null, rhr: opened?.restingHr ?? null },
  };
}

export type BodyScreenProps = { day: string; onBack: (() => void) | null };

/** Body: the latest heart rate, the six vitals and the day's heart-rate line. */
export function BodyScreen({ day, onBack }: BodyScreenProps) {
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();
  const record = dayAt(dataset.days, day);
  const chart = record?.heartRate ?? null;
  const energy = energyView(dataset, day);
  const energyLevel = energy.status === 'ok' ? energy.value.now : null;
  if (!record || record.steps === null) {
    return (
      <DetailFrame day={day} title="Body" subtitle={formatDayLong(day)} onBack={onBack}>
        <Card className="items-center gap-3 px-4 py-8">
          <span aria-hidden className="grid grid-cols-10 gap-1.5">
            {Array.from({ length: 30 }, (_, index) => (
              <span key={index} className="size-[15px] rounded-pill border border-df" />
            ))}
          </span>
          <HandNote className="text-h3">No body data</HandNote>
          <p className="text-sm text-mut">{formatDayLong(day)} has no readings.</p>
          <button
            type="button"
            onClick={() => demoActions.phonePush({ id: 'strap' })}
            className="h-10 w-full rounded-xl bg-ac text-body font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            Sync now
          </button>
        </Card>
      </DetailFrame>
    );
  }

  const { entries, band, baseline, readings } = vitalsFor(dataset, day);
  const present = entries.filter((entry) => entry.value !== null).length;
  const off = entries.filter((entry) => entry.tone === 'accent' && entry.label !== 'Stress').length;

  const headline =
    off > 0
      ? `${off} off`
      : present < entries.length
        ? `${present} of ${entries.length}`
        : baseline !== null
          ? 'Building'
          : 'All normal';

  const points: Point[] =
    chart === null
      ? []
      : chart.offsets.map((offset, index) => ({
          minute: offset,
          label: clockAt(offset),
          value: chart.values[index] ?? 0,
        }));
  const last = points.at(-1) ?? null;
  const values = points.map((point) => point.value);
  const stats =
    points.length === 0
      ? null
      : {
          avg: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length),
          min: Math.min(...values),
          max: Math.max(...values),
          count: points.length,
        };

  return (
    <DetailFrame
      day={day}
      title="Body"
      subtitle={`${formatDayLong(day)}${energyLevel === null ? '' : ` · ${energyLevel}%`}`}
      onBack={onBack}
      actions={
        <span aria-hidden className="flex size-8 items-center justify-center rounded-xl bg-card text-mut">
          <CalendarDays className="size-4" />
        </span>
      }
    >
      <div className="flex gap-1.5">
        <span className="rounded-pill bg-well px-2.5 py-1 text-caption font-bold text-ink">Energy</span>
        <span className="rounded-pill bg-well px-2.5 py-1 text-caption font-bold text-ink">VO2 max</span>
      </div>

      <Card data-region="hr-chart" className="gap-1.5 px-5 py-3.5">
        <SectionHead
          right={
            last ? (
              <span className="text-caption text-mut">Latest · {last.label}</span>
            ) : (
              <span className="text-caption text-mut">No data</span>
            )
          }
        >
          <Caption>Heart rate</Caption>
        </SectionHead>
        <div className="flex items-end justify-between gap-2">
          <span className="flex items-baseline gap-1.5">
            {last ? (
              <PhoneNumber
                value={String(last.value)}
                fontSize={96}
                label={`Heart rate ${last.value} bpm`}
                className="text-hero leading-none font-bold tracking-hero text-ink"
              />
            ) : (
              <span className="text-hero leading-none font-bold tracking-hero text-dim">—</span>
            )}
            <span className="text-label font-bold text-mut">bpm</span>
          </span>
          <HandNote className="pb-1">{last ? 'now' : 'no beats'}</HandNote>
        </div>
        {stats ? (
          <p className="sr-only">
            Day heart rate: {stats.count} readings, from {stats.min} to {stats.max} bpm, latest {last?.value} at{' '}
            {last?.label}.
          </p>
        ) : null}
      </Card>

      <div data-region="vitals" className="flex flex-col gap-2">
        <SectionHead right={<span className="text-sm font-bold text-acx">{headline}</span>}>
          <Caption>Vitals</Caption>
        </SectionHead>
        <div className="grid grid-cols-3 gap-2">
          {entries.map((entry) => (
            <VitalTile
              key={entry.label}
              label={entry.label}
              value={entry.text}
              prefix={entry.prefix}
              unit={entry.unit}
              caption={entry.caption}
              tone={entry.tone}
            />
          ))}
        </div>
      </div>

      {points.length > 0 && stats ? (
        <ChartFrame
          title="Minute heart rate"
          description={`Avg ${stats.avg} bpm · Min ${stats.min} · Max ${stats.max} · Pts ${count(stats.count)}`}
          summary={`Heart rate through ${formatDayLong(day)}: ${stats.count} five-minute readings, from ${stats.min} to ${stats.max} bpm.`}
          config={HEART_CONFIG}
          className="px-4 py-3.5"
          chartClassName="h-32"
        >
          <MinuteChart points={points} reduced={reduced} />
        </ChartFrame>
      ) : (
        <Card className="gap-2 px-4 py-3.5">
          <Caption>Minute heart rate</Caption>
          <EmptyBox className="min-h-[62px]">
            <p className="text-sm font-bold text-mut">Nothing measured today.</p>
            <p className="text-caption text-dim">No minute beats.</p>
          </EmptyBox>
        </Card>
      )}

      <div className="flex min-h-8 items-center gap-2 rounded-card bg-card px-4 py-2">
        <Activity aria-hidden className="size-4 text-acx" />
        <span className="flex-1 text-body text-ink">Spot readings</span>
        <span className="text-caption text-mut">None today</span>
      </div>

      {baseline !== null ? (
        <Card className="gap-2 px-4 py-3.5">
          <SectionHead right={<span className="text-caption font-bold text-acx">Building</span>}>
            <Caption>Baseline</Caption>
          </SectionHead>
          <span className="text-body font-bold text-ink">
            Night {baseline.nights} of {baseline.of}
          </span>
          <div className="flex gap-1.5" aria-hidden>
            {Array.from({ length: baseline.of }, (_, index) => (
              <span
                key={index}
                className={`size-2.5 rounded-pill ${index < baseline.nights ? 'bg-ac' : 'border border-df'}`}
              />
            ))}
          </div>
          <p className="text-caption text-dim">Tiers settle at 14 nights.</p>
        </Card>
      ) : band !== null ? (
        <Card className="gap-2 px-4 py-3.5">
          <SectionHead right={<span className="text-caption text-mut">{band.baseline.nights} nights</span>}>
            <Caption>Overnight baseline</Caption>
          </SectionHead>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-caption text-mut">HRV</span>
              <span className="text-title font-bold text-ink">
                {readings.hrv === null ? '—' : `${Math.round(readings.hrv)} ms`}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-caption text-mut">RHR</span>
              <span className="text-title font-bold text-ink">
                {readings.rhr === null ? '—' : `${Math.round(readings.rhr)} bpm`}
              </span>
            </div>
          </div>
        </Card>
      ) : null}
    </DetailFrame>
  );
}
