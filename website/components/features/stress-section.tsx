'use client';

import {
  Activity,
  AudioWaveform,
  Droplets,
  HeartPulse,
  Thermometer,
  Wind,
  Zap,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, type BarShapeProps } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@/components/charts/chart-frame';
import { formatDayLong, formatDayShort } from '@/components/dashboard/format';
import { MagicCard } from '@/components/effects/magic-card';
import { IconTile } from '@/components/icons/icon-tile';
import { usePrefersReducedMotion } from '@/components/home/hero-media';
import type { ChartConfig } from '@/components/ui/chart';
import { rangeDays, useDemoDataset } from '@/lib/store';
import { nightVitalsView, stressView, type NightVitals, type StressDay } from '@/lib/views';
import { CapabilityHeading } from './capability-heading';
import { FeatureReveal } from './feature-reveal';

const CHART_CONFIG = { minutes: { label: 'Minutes', color: 'var(--dg)' } } satisfies ChartConfig;

const ZONE_FILL = ['var(--dg)', 'var(--df)', 'var(--ac)'] as const;

function zoneShape({ x, y, width, height, index }: BarShapeProps) {
  return <rect x={x} y={y} width={width} height={height} rx={3} fill={ZONE_FILL[index] ?? 'var(--dg)'} />;
}

/** Body signals and stress: stress zones beside the six overnight vitals. */
export function StressSection() {
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();

  let stress: { date: string; value: StressDay } | null = null;
  for (const day of rangeDays(dataset, dataset.anchor, 7).reverse()) {
    const view = stressView(dataset, day.date);
    if (view.status === 'ok') {
      stress = { date: day.date, value: view.value };
      break;
    }
  }

  let vitals: { date: string; value: NightVitals } | null = null;
  for (const day of rangeDays(dataset, dataset.anchor, 14).reverse()) {
    const view = nightVitalsView(dataset, day.date);
    if (view.status === 'ok') {
      vitals = { date: day.date, value: view.value };
      break;
    }
  }

  const zones = stress
    ? [
        { zone: 'Low', minutes: stress.value.zones.low },
        { zone: 'Medium', minutes: stress.value.zones.medium },
        { zone: 'High', minutes: stress.value.zones.high },
      ]
    : [];
  const zoneData = zones.map((entry) => ({ ...entry, dateLabel: entry.zone }));
  const summary = stress
    ? `Stress on ${formatDayLong(stress.date)}: low ${stress.value.zones.low} minutes, medium ${stress.value.zones.medium} minutes, high ${stress.value.zones.high} minutes. Average ${stress.value.average}.`
    : 'Stress: no record in the last week.';

  const signals = vitals
    ? [
        { id: 'rhr', label: 'Resting HR', icon: HeartPulse, value: `${vitals.value.restingHr ?? 'n/a'}`, unit: 'bpm', note: 'Overnight low' },
        { id: 'hrv', label: 'HRV', icon: Activity, value: `${vitals.value.hrv ?? 'n/a'}`, unit: 'ms', note: 'Overnight' },
        { id: 'sdnn', label: 'SDNN', icon: AudioWaveform, value: `${vitals.value.sdnn ?? 'n/a'}`, unit: 'ms', note: 'Overnight' },
        { id: 'breath', label: 'Breathing', icon: Wind, value: `${vitals.value.respiration ?? 'n/a'}`, unit: 'br/min', note: 'In sleep' },
        {
          id: 'spo2',
          label: 'SpO2',
          icon: Droplets,
          value: `${vitals.value.spo2.value ?? 'n/a'}`,
          unit: '%',
          note: `${vitals.value.spo2.samples} samples`,
        },
        {
          id: 'temp',
          label: 'Skin temperature',
          icon: Thermometer,
          value: `${vitals.value.skinTemperature.value ?? 'n/a'}`,
          unit: '°C',
          note:
            vitals.value.skinTemperature.deviation === null
              ? 'No deviation'
              : `${vitals.value.skinTemperature.deviation > 0 ? '+' : ''}${vitals.value.skinTemperature.deviation} °C from usual`,
        },
      ]
    : [];

  return (
    <FeatureReveal>
      <section aria-labelledby="capability-stress-title">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-10">
          <CapabilityHeading id="capability-stress-title" icon={Zap} title="Body signals and stress">
            Overnight vitals and a waking day split across low, medium and high stress zones.
          </CapabilityHeading>

          <ChartFrame
            title="Stress zones"
            description={
              stress
                ? `Minutes in each zone on ${formatDayShort(stress.date)} · average ${stress.value.average} · 06:00–22:00`
                : 'No stress record in the last week'
            }
            summary={summary}
            config={CHART_CONFIG}
            chartClassName="h-48"
          >
            <BarChart accessibilityLayer data={zoneData} layout="vertical" margin={{ left: 0, right: 12, top: 4 }}>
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
          </ChartFrame>
        </div>

        <MagicCard className="mt-3 rounded-card bg-card p-4 [--background:var(--card)] md:p-5">
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-3">
              <h4 className="text-caption font-medium tracking-caps text-mut uppercase">Night vitals</h4>
              {vitals && <span className="text-sm text-mut">{formatDayLong(vitals.date)}</span>}
            </div>
            <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {signals.map((signal) => (
                <div key={signal.id} className="flex items-start gap-3 rounded-md bg-well/50 p-3">
                  <IconTile icon={signal.icon} />
                  <div className="min-w-0">
                    <dt className="text-caption font-medium tracking-caps text-mut uppercase">{signal.label}</dt>
                    <dd className="mt-0.5 font-mono text-value tabular-nums text-ink">
                      {signal.value}
                      <span className="ml-1 text-caption text-mut">{signal.unit}</span>
                    </dd>
                    <dd className="text-caption text-mut">{signal.note}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </MagicCard>
      </section>
    </FeatureReveal>
  );
}
