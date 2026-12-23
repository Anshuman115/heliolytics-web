'use client';

import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Gauge } from 'lucide-react';
import { BAND_LABEL } from '@shared/components/dashboard/readiness-status';
import { formatDayLong, formatDayShort } from '@shared/lib/format';
import { READINESS_STATUS } from '@shared/components/dashboard/readiness-status';
import { Value } from '@shared/components/dashboard/value';
import { Dot, type DotKind } from '@shared/components/dots/dot';
import { ThirtyDots, type ThirtyDotsDay } from '@shared/components/dots/thirty-dots';
import { MagicCard } from '@/components/effects/magic-card';
import { addDays, type DemoDay, type Readiness, type ReadinessVerdict } from '@shared/lib/demo';
import { useDemoDataset } from '@/lib/store';
import { windowDays } from '@shared/lib/dashboard/days';
import { CapabilityHeading } from './capability-heading';
import { FeatureReveal } from './feature-reveal';

const DOT_COUNT = 30;

const VERDICT_ARROW: Record<ReadinessVerdict, typeof ArrowUpRight> = {
  Push: ArrowUpRight,
  Train: ArrowUpRight,
  Easy: ArrowDownRight,
  Rest: ArrowDownRight,
};

function spokenScore(readiness: Readiness): string {
  if (readiness.status === 'scored' && readiness.score !== null && readiness.band) {
    return `Readiness score: ${readiness.score} of 100, ${BAND_LABEL[readiness.band]}`;
  }
  return `Readiness score: not available, ${READINESS_STATUS[readiness.status].word.toLowerCase()}`;
}

function dotKind(day: DemoDay | undefined, selected: boolean): DotKind {
  if (selected) return 'today';
  if (!day) return 'empty';
  if (day.readiness.status === 'pending') return 'pending';
  return day.readiness.band ?? 'empty';
}

/** Recovery and readiness, led by the 30-dot grid a visitor can scrub. */
export function ReadinessSection() {
  const dataset = useDemoDataset();
  const [picked, setPicked] = useState<string | null>(null);

  const days = windowDays(dataset.days, dataset.anchor, DOT_COUNT);
  const fallback =
    [...days].reverse().find((day) => day?.readiness.status === 'scored')?.date ?? dataset.anchor;
  const date = picked && days.some((day) => day?.date === picked) ? picked : fallback;
  const day = days.find((entry) => entry?.date === date);
  const readiness = day?.readiness;
  const scored = readiness?.status === 'scored' && readiness.score !== null && readiness.band !== null;
  const VerdictArrow = readiness?.verdict ? VERDICT_ARROW[readiness.verdict] : null;

  const dots: ThirtyDotsDay[] = days.map((entry, index) => {
    const dotDate = addDays(dataset.anchor, index - (DOT_COUNT - 1));
    const selected = dotDate === date;
    return {
      date: dotDate,
      kind: dotKind(entry, selected),
      label: entry
        ? `${formatDayShort(dotDate)}, ${READINESS_STATUS[entry.readiness.status].spoken(entry.readiness)}`
        : `${formatDayShort(dotDate)}, before the history starts`,
      selected,
      disabled: !entry,
    };
  });

  return (
    <FeatureReveal>
      <section aria-labelledby="capability-readiness-title">
        <CapabilityHeading id="capability-readiness-title" icon={Gauge} title="Recovery and readiness">
          A daily score from nightly HRV, resting heart rate and sleep, measured against your own baseline.
        </CapabilityHeading>

        <MagicCard className="mt-6 rounded-card bg-card p-5 [--background:var(--card)] md:p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-10">
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="group"
                    aria-label={readiness ? spokenScore(readiness) : 'Readiness score: not available'}
                    className="flex min-h-14 items-center text-verdict font-bold leading-none tracking-num text-ink md:text-display"
                  >
                    {scored && readiness ? (
                      <Value value={readiness.score} />
                    ) : (
                      <span aria-hidden className="text-mut">
                        —
                      </span>
                    )}
                  </div>
                  {scored && readiness?.verdict && VerdictArrow ? (
                    <span className="inline-flex items-center gap-1.5 rounded-chip bg-ac py-1.5 pr-3 pl-2.5 text-body font-bold text-onac">
                      <VerdictArrow aria-hidden className="size-4" strokeWidth={2.5} />
                      {readiness.verdict}
                    </span>
                  ) : (
                    readiness && (
                      <span className="inline-flex items-center gap-2 rounded-pill bg-well py-1.5 pr-3 pl-2 text-sm font-bold text-ink">
                        <Dot
                          kind={
                            readiness.status === 'pending' || readiness.status === 'calibrating'
                              ? 'pending'
                              : 'empty'
                          }
                          size={12}
                        />
                        {READINESS_STATUS[readiness.status].word}
                      </span>
                    )
                  )}
                </div>
                <span className="text-sm text-mut">{formatDayLong(date)}</span>
              </div>

              <div className="flex flex-col gap-2 text-sm text-mut">
                {scored && readiness?.band && (
                  <span className="inline-flex w-fit items-center gap-2 rounded-pill bg-well py-1 pr-3 pl-2 font-medium text-ink">
                    <Dot kind={readiness.band} size={12} />
                    {BAND_LABEL[readiness.band]}
                  </span>
                )}
                <span>
                  {readiness ? READINESS_STATUS[readiness.status].note(readiness) : 'No record for this day.'}
                </span>
              </div>

              <p className="max-w-prose text-sm text-mut">
                A research-informed product score, not a medical measure or a vendor equivalent.
              </p>
            </div>

            <div className="lg:border-l lg:border-line lg:pl-10">
              <ThirtyDots
                days={dots}
                label="Readiness, last 30 days"
                onSelect={setPicked}
                dotSize={20}
              />
            </div>
          </div>
        </MagicCard>
      </section>
    </FeatureReveal>
  );
}
