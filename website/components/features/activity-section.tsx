'use client';

import { Dumbbell, Flower2, HeartPulse, Route, Shapes, Trophy } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@/components/charts/chart-frame';
import { formatDayShort } from '@/components/dashboard/format';
import { IconTile } from '@/components/icons/icon-tile';
import { usePrefersReducedMotion } from '@/components/home/hero-media';
import type { ChartConfig } from '@/components/ui/chart';
import { useDemoDataset } from '@/lib/store';
import { activeMinutesView } from '@/lib/views';
import { CapabilityHeading } from './capability-heading';
import { FeatureReveal } from './feature-reveal';

const CHART_CONFIG = {
  moderate: { label: 'Moderate', color: 'var(--df)' },
  vigorous: { label: 'Vigorous', color: 'var(--ac)' },
} satisfies ChartConfig;

/** The app's six sport families, from its sport chooser. */
const FAMILIES = [
  { id: 'distance', label: 'Distance', icon: Route },
  { id: 'indoor', label: 'Indoor cardio', icon: HeartPulse },
  { id: 'strength', label: 'Strength', icon: Dumbbell },
  { id: 'mind', label: 'Mind and body', icon: Flower2 },
  { id: 'games', label: 'Games', icon: Trophy },
  { id: 'other', label: 'Other', icon: Shapes },
] as const;

/** Activity and workouts: intensity zones, the weekly aim and the sport families. */
export function ActivitySection() {
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();

  const active = activeMinutesView(dataset, dataset.anchor);
  const value = active.status === 'ok' ? active.value : null;
  const points = (value?.days7 ?? []).map((day) => ({
    date: day.date,
    tick: formatDayShort(day.date),
    dateLabel: formatDayShort(day.date),
    moderate: day.moderate,
    vigorous: day.vigorous,
  }));
  const summary = value
    ? `Active minutes over seven days: ${value.total7} of a ${value.aim} minute aim, ${value.moderate} moderate and ${value.vigorous} vigorous today.`
    : 'Active minutes: no values for this week.';

  return (
    <FeatureReveal delay={0.05}>
      <section aria-labelledby="capability-activity-title">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <CapabilityHeading id="capability-activity-title" icon={Dumbbell} title="Activity and workouts">
              Moderate and vigorous zone minutes from recorded workouts and automatic movement.
            </CapabilityHeading>

            <dl className="grid grid-cols-3 gap-2">
              {[
                { label: 'This week', value: value ? `${value.total7} min` : 'n/a' },
                { label: 'Weekly aim', value: value ? `${value.aim} min` : 'n/a' },
                { label: 'Remaining', value: value ? (value.aimMet ? 'Aim met' : `${value.remaining} min`) : 'n/a' },
              ].map((stat) => (
                <div key={stat.label} className="min-w-[5.5rem] rounded-card bg-card p-3">
                  <dt className="text-caption font-medium tracking-caps text-mut uppercase">{stat.label}</dt>
                  <dd className="mt-1 font-mono text-value tabular-nums text-ink">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <ul aria-label="Sport families" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {FAMILIES.map((family) => (
              <li key={family.id} className="flex flex-col items-center gap-2 rounded-card bg-card px-2 py-3 text-center">
                <IconTile icon={family.icon} />
                <span className="text-caption text-mut">{family.label}</span>
              </li>
            ))}
          </ul>

          <ChartFrame
            title="Intensity zones"
            description={`Moderate (grey) and vigorous (lime) minutes, seven days to ${formatDayShort(dataset.anchor)}`}
            summary={summary}
            config={CHART_CONFIG}
            chartClassName="h-52"
          >
            <BarChart accessibilityLayer data={points} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="tick" {...frameAxis} />
              <YAxis width={34} {...frameAxis} />
              {frameTooltip({ unit: 'min' })}
              <Bar dataKey="moderate" name="Moderate" stackId="zones" fill="var(--color-moderate)" radius={[0, 0, 3, 3]} isAnimationActive={!reduced} />
              <Bar dataKey="vigorous" name="Vigorous" stackId="zones" fill="var(--color-vigorous)" radius={[3, 3, 0, 0]} isAnimationActive={!reduced} />
            </BarChart>
          </ChartFrame>
        </div>
      </section>
    </FeatureReveal>
  );
}
