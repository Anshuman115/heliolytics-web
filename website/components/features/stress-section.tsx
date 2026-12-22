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
import { ChartCard } from '@shared/components/charts/chart-card';
import { StressPreview, type ZonePoint } from '@/components/charts/chart-preview';
import { LazyChart } from '@/components/charts/lazy-chart';
import { formatDayLong, formatDayShort } from '@shared/lib/format';
import { MagicCard } from '@/components/effects/magic-card';
import { IconTile } from '@shared/components/icons/icon-tile';
import { useDemoDataset } from '@/lib/store';
import { rangeDays } from '@shared/lib/dashboard/days';
import { stressView, type StressDay } from '@/lib/views';
import { nightVitalsView, type NightVitals } from '@/lib/views/day/night-vitals';
import { CapabilityHeading } from './capability-heading';
import { FeatureReveal } from './feature-reveal';

/** The chart ships in its own chunk; nothing above the fold imports it. */
const loadChart = () => import('./charts/stress-chart');

/** Body signals and stress: stress zones beside the six overnight vitals. */
export function StressSection() {
  const dataset = useDemoDataset();

  let stress: { date: string; value: StressDay } | null = null;
  for (const day of rangeDays(dataset.days, dataset.anchor, 7).reverse()) {
    const view = stressView(dataset, day.date);
    if (view.status === 'ok') {
      stress = { date: day.date, value: view.value };
      break;
    }
  }

  let vitals: { date: string; value: NightVitals } | null = null;
  for (const day of rangeDays(dataset.days, dataset.anchor, 14).reverse()) {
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
  const zoneData: ZonePoint[] = zones.map((entry) => ({ ...entry, dateLabel: entry.zone }));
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
            Overnight vitals and the day&apos;s stress minutes split across low, medium and high zones.
          </CapabilityHeading>

          <ChartCard
            title="Stress zones"
            description={
              stress
                ? `The day's stress minutes in each zone on ${formatDayShort(stress.date)} · average ${stress.value.average}`
                : 'No stress record in the last week'
            }
            summary={summary}
            chartClassName="h-48"
          >
            <LazyChart load={loadChart} props={{ points: zoneData }} preview={<StressPreview points={zoneData} />} />
          </ChartCard>
        </div>

        <MagicCard className="mt-3 rounded-card bg-card p-4 [--background:var(--card)] md:p-5">
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-3">
              <h4 className="text-caption font-medium tracking-caps text-mut uppercase">Night vitals</h4>
              {vitals && <span className="text-sm text-mut">{formatDayLong(vitals.date)}</span>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {signals.map((signal) => (
                <div key={signal.id} className="flex items-start gap-3 rounded-md bg-well/50 p-3">
                  <IconTile icon={signal.icon} />
                  <dl className="min-w-0">
                    <dt className="text-caption font-medium tracking-caps text-mut uppercase">{signal.label}</dt>
                    <dd className="mt-0.5 font-mono text-value tabular-nums text-ink">
                      {signal.value}
                      <span className="ml-1 text-caption text-mut">{signal.unit}</span>
                    </dd>
                    <dd className="text-caption text-mut">{signal.note}</dd>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </MagicCard>
      </section>
    </FeatureReveal>
  );
}
