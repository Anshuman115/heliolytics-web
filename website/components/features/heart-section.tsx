'use client';

import { HeartPulse } from 'lucide-react';
import { ChartCard } from '@shared/components/charts/chart-card';
import { HeartPreview, type BandTrendPoint } from '@/components/charts/chart-preview';
import { LazyChart } from '@/components/charts/lazy-chart';
import { formatDayLong, formatDayShort } from '@shared/lib/format';
import { useDemoDataset } from '@/lib/store';
import { rangeDays } from '@shared/lib/dashboard/days';
import { seriesRange, yourNormalView, type YourNormalZone } from '@/lib/views';
import { nightVitalsView, type NightVitals } from '@/lib/views/day/night-vitals';
import { CapabilityHeading } from './capability-heading';
import { FeatureReveal } from './feature-reveal';

const WINDOW = 30;

/** The chart ships in its own chunk; nothing above the fold imports it. */
const loadChart = () => import('./charts/heart-chart');

const ZONE_WORD: Record<YourNormalZone, string> = {
  low: 'Below usual range',
  normal: 'In usual range',
  high: 'Above usual range',
};

type HrvPoint = BandTrendPoint & { zone: YourNormalZone | null };

/** Heart rate and HRV, led by HRV against the reader's own usual band. */
export function HeartSection() {
  const dataset = useDemoDataset();
  const end = dataset.anchor;

  const points: HrvPoint[] = rangeDays(dataset.days, end, WINDOW).map((day) => {
    const view = yourNormalView(dataset, day.date);
    const signal = view.status === 'ok' ? view.value.signals.find((entry) => entry.id === 'hrv') : undefined;
    const band =
      signal && signal.low !== null && signal.high !== null ? ([signal.low, signal.high] as [number, number]) : null;
    return {
      date: day.date,
      tick: formatDayShort(day.date),
      dateLabel: formatDayLong(day.date),
      value: signal?.value ?? null,
      band,
      zone: signal?.zone ?? null,
    };
  });

  const latest = [...points].reverse().find((point) => point.value !== null && point.band !== null);
  let vitals: NightVitals | null = null;
  for (const day of rangeDays(dataset.days, end, 14).reverse()) {
    const view = nightVitalsView(dataset, day.date);
    if (view.status === 'ok') {
      vitals = view.value;
      break;
    }
  }
  const range = seriesRange(points);
  const summary = latest && range
    ? `Overnight HRV over ${WINDOW} nights: from ${range.min} to ${range.max} ms. Usual range on ${formatDayLong(latest.date)}: ${latest.band?.[0]} to ${latest.band?.[1]} ms.`
    : 'Overnight HRV: no values in this window.';

  const stats = [
    { label: 'Resting HR', value: vitals?.restingHr ?? null, unit: 'bpm' },
    { label: 'HRV', value: vitals?.hrv ?? null, unit: 'ms' },
    { label: 'SDNN', value: vitals?.sdnn ?? null, unit: 'ms' },
  ];

  return (
    <FeatureReveal delay={0.05}>
      <section aria-labelledby="capability-heart-title">
        <div className="flex flex-col gap-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end lg:gap-10">
            <CapabilityHeading id="capability-heart-title" icon={HeartPulse} title="Heart rate and HRV">
              Continuous heart rate, overnight HRV and SDNN, read against your own usual range.
            </CapabilityHeading>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {stats.map((stat) => (
                <dl key={stat.label} className="rounded-card bg-card p-3.5">
                  <dt className="text-caption font-medium tracking-caps text-mut uppercase">{stat.label}</dt>
                  <dd className="mt-1 font-mono text-value tabular-nums text-ink">
                    {stat.value ?? 'n/a'}
                    {stat.value !== null && <span className="ml-1 text-caption text-mut">{stat.unit}</span>}
                  </dd>
                </dl>
              ))}
              <dl className="rounded-card bg-card p-3.5">
                <dt className="text-caption font-medium tracking-caps text-mut uppercase">Usual range</dt>
                <dd className="mt-1 font-mono text-value tabular-nums text-ink">
                  {latest?.band ? `${latest.band[0]}–${latest.band[1]}` : 'n/a'}
                  {latest?.band && <span className="ml-1 text-caption text-mut">ms</span>}
                </dd>
                <dd className="mt-0.5 text-caption text-mut">{latest?.zone ? ZONE_WORD[latest.zone] : 'No band yet'}</dd>
              </dl>
            </div>
          </div>

          <ChartCard
            title="HRV against your usual range"
            description={`Overnight HRV in ms; the band is your 25th to 75th percentile, ${WINDOW} nights to ${formatDayShort(end)}`}
            summary={summary}
            chartClassName="h-56 md:h-64"
          >
            <LazyChart load={loadChart} props={{ points }} preview={<HeartPreview points={points} />} />
          </ChartCard>
        </div>
      </section>
    </FeatureReveal>
  );
}
