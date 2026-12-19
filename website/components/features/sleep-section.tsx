'use client';

import { useState } from 'react';
import { Moon } from 'lucide-react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@/components/charts/chart-frame';
import { Hypnogram } from '@/components/charts/hypnogram';
import { formatDayLong, formatDayShort, formatDuration } from '@/components/dashboard/format';
import { DotPattern } from '@/components/effects/dot-pattern';
import { MagicCard } from '@/components/effects/magic-card';
import { usePrefersReducedMotion } from '@/components/home/hero-media';
import type { ChartConfig } from '@/components/ui/chart';
import type { SleepStages } from '@/lib/demo';
import { rangeDays, useDemoDataset } from '@/lib/store';
import { trendsView } from '@/lib/views';
import { cn } from '@/lib/utils';
import { CapabilityHeading } from './capability-heading';
import { FeatureReveal } from './feature-reveal';

const NIGHTS = 7;
const TREND_DAYS = 30;
const TREND_CONFIG = { value: { label: 'Sleep score', color: 'var(--ac)' } } satisfies ChartConfig;

const STAGES = [
  { id: 'deep', label: 'Deep', fill: 'bg-dg', pick: (stages: SleepStages) => stages.deep },
  { id: 'light', label: 'Light', fill: 'bg-dl', pick: (stages: SleepStages) => stages.light },
  { id: 'rem', label: 'REM', fill: 'bg-df', pick: (stages: SleepStages) => stages.rem },
  { id: 'wake', label: 'Awake', fill: 'bg-ac', pick: (stages: SleepStages) => stages.wake },
] as const;

/** Sleep: a scrubbable night timeline, the stage totals, and the score trend. */
export function SleepSection() {
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();
  const [picked, setPicked] = useState<string | null>(null);

  const nights = rangeDays(dataset, dataset.anchor, NIGHTS).filter((day) => day.sleep.main !== null);
  const date = nights.find((night) => night.date === picked)?.date ?? nights.at(-1)?.date;
  const night = nights.find((entry) => entry.date === date);
  const session = night?.sleep.main ?? null;

  const trend = trendsView(dataset, date ?? dataset.anchor, 'sleep', 'month');
  const trendValue = trend.status === 'ok' ? trend.value : null;
  const points = (trendValue?.points ?? []).map((point) => ({
    date: point.date,
    tick: formatDayShort(point.date),
    dateLabel: formatDayLong(point.date),
    value: point.value,
  }));
  const known = points.filter((point) => point.value !== null).map((point) => point.value as number);
  const summary = known.length
    ? `Sleep score over ${TREND_DAYS} nights: from ${Math.min(...known)} to ${Math.max(...known)} percent.`
    : 'Sleep score: no values in this window.';

  return (
    <FeatureReveal delay={0.05}>
      <section aria-labelledby="capability-sleep-title">
        <div className="mb-6">
          <CapabilityHeading id="capability-sleep-title" icon={Moon} title="Sleep">
            Main sleep and naps, stage timelines, a score with its factors, and a sleep plan.
          </CapabilityHeading>
        </div>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <MagicCard className="rounded-card bg-card p-5 [--background:var(--card)]">
            <DotPattern width={18} height={18} cr={1} className="text-line/60" />
            <div className="relative z-10 flex flex-col gap-4">
              {session && date ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-caption font-medium tracking-caps text-mut uppercase">Night timeline</span>
                    <div role="group" aria-label="Pick a night" className="flex flex-wrap gap-1.5">
                      {nights.map((entry) => (
                        <button
                          key={entry.date}
                          type="button"
                          aria-pressed={entry.date === date}
                          aria-label={`Night of ${formatDayLong(entry.date)}`}
                          onClick={() => setPicked(entry.date)}
                          className={cn(
                            'cursor-pointer rounded-chip border px-2.5 py-1 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ac',
                            entry.date === date
                              ? 'border-ac bg-ac font-bold text-onac'
                              : 'border-line text-mut hover:border-mut hover:text-ink',
                          )}
                        >
                          {formatDayShort(entry.date)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div role="region" aria-label={`Night timeline for ${formatDayLong(date)}`} className="rounded-md bg-bg/60 p-3">
                    <Hypnogram session={session} />
                  </div>

                  <ul aria-label="Stage totals" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-mut">
                    {STAGES.map((stage) => (
                      <li key={stage.id} className="flex items-center gap-1.5">
                        <span aria-hidden className={cn('size-2 rounded-xs', stage.fill)} />
                        <span>{stage.label}</span>
                        <span className="font-mono tabular-nums text-ink">{formatDuration(stage.pick(session.stages))}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-sm text-mut">
                    {formatDuration(session.timeInBed)} in bed · {session.efficiency}% efficiency
                    {night && night.sleep.naps.length > 0
                      ? ` · ${night.sleep.naps.length} nap${night.sleep.naps.length === 1 ? '' : 's'}`
                      : ''}
                  </p>
                </>
              ) : (
                <p className="text-body text-mut">No recorded night in the last week.</p>
              )}
            </div>
          </MagicCard>

          <ChartFrame
            title="Sleep score"
            description={`Score out of 100, ${TREND_DAYS} nights to ${date ? formatDayShort(date) : 'today'}`}
            summary={summary}
            config={TREND_CONFIG}
            chartClassName="h-56 lg:h-60"
          >
            <LineChart accessibilityLayer data={points} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={28} {...frameAxis} />
              <YAxis width={34} domain={[0, 100]} ticks={[0, 50, 100]} {...frameAxis} />
              {frameTooltip({ unit: 'of 100' })}
              <Line
                dataKey="value"
                name="Sleep score"
                type="monotone"
                stroke="var(--color-value)"
                strokeWidth={2}
                dot={{ r: 2, fill: 'var(--color-value)', stroke: 'none' }}
                activeDot={{ r: 4 }}
                isAnimationActive={!reduced}
              />
            </LineChart>
          </ChartFrame>
        </div>
      </section>
    </FeatureReveal>
  );
}
