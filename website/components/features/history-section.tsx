'use client';

import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { CalendarRange } from 'lucide-react';
import {
  ContributionGraph,
  ContributionGraphBlock,
  ContributionGraphCalendar,
  type Activity,
} from '@/components/charts/contribution-graph';
import { formatDayLong } from '@shared/lib/format';
import { READINESS_STATUS } from '@shared/components/dashboard/readiness-status';
import { Dot } from '@shared/components/dots/dot';
import { MagicCard } from '@/components/effects/magic-card';
import { useDemoDataset } from '@shared/lib/store';
import { CapabilityHeading } from './capability-heading';
import { FeatureReveal } from './feature-reveal';

const LEVEL = { good: 3, fair: 2, low: 1 } as const;
const MAX_LEVEL = 3;
const BLOCK = 9;
const MARGIN = 3;

function paint(level: number) {
  if (level === 3) return { fill: 'var(--dg)', stroke: 'transparent', strokeWidth: 0 };
  if (level === 2) return { fill: 'transparent', stroke: 'var(--df)', strokeWidth: 2 };
  if (level === 1) return { fill: 'var(--dl)', stroke: 'transparent', strokeWidth: 0 };
  return { fill: 'transparent', stroke: 'var(--dl)', strokeWidth: 1.5 };
}

/** Long-term history: a year of readiness as dots, inspected by pointer or arrow keys. */
export function HistorySection() {
  const dataset = useDemoDataset();
  const readoutId = useId();
  const hintId = useId();
  const [picked, setPicked] = useState<string | null>(null);

  const lastScored = [...dataset.days].reverse().find((day) => day.readiness.status === 'scored');
  const active = dataset.days.find((day) => day.date === picked) ?? lastScored ?? dataset.days.at(-1);

  const data = useMemo<Activity[]>(
    () =>
      dataset.days.map((day) => {
        const level = day.readiness.band ? LEVEL[day.readiness.band] : 0;
        return { date: day.date, count: level > 0 ? 1 : 0, level };
      }),
    [dataset],
  );
  const daysByDate = useMemo(() => new Map(dataset.days.map((day) => [day.date, day])), [dataset]);
  const counts = useMemo(
    () =>
      data.reduce(
        (total, entry) => {
          if (entry.level === 3) total.good += 1;
          else if (entry.level === 2) total.fair += 1;
          else if (entry.level === 1) total.low += 1;
          else total.empty += 1;
          return total;
        },
        { good: 0, fair: 0, low: 0, empty: 0 },
      ),
    [data],
  );

  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!active) return;
    const index = dataset.days.findIndex((day) => day.date === active.date);
    const moves: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index - 7,
      ArrowDown: index + 7,
      PageUp: index - 30,
      PageDown: index + 30,
      Home: 0,
      End: dataset.days.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const clamped = Math.max(0, Math.min(dataset.days.length - 1, next));
    const day = dataset.days[clamped];
    if (day) setPicked(day.date);
  };

  return (
    <FeatureReveal>
      <section aria-labelledby="capability-history-title">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start lg:gap-10">
          <div className="flex flex-col gap-5">
            <CapabilityHeading id="capability-history-title" icon={CalendarRange} title="Long-term history">
              A year of readiness, a dot a day. Trends covers day to year, and compare sets two periods side by side.
            </CapabilityHeading>

            <div className="rounded-card bg-card p-4">
              <p className="text-caption font-medium tracking-caps text-mut uppercase">Inspecting</p>
              <p id={readoutId} aria-live="polite" className="mt-1 text-body text-ink first-letter:uppercase">
                {active
                  ? `${formatDayLong(active.date)} · ${READINESS_STATUS[active.readiness.status].spoken(active.readiness)}`
                  : 'No history yet'}
              </p>
              <p className="mt-1 text-sm text-mut">
                {counts.good} good · {counts.fair} fair · {counts.low} low · {counts.empty} without a score
              </p>
            </div>

            <ul aria-label="Dot legend" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-mut">
              {[
                { level: 3, word: 'Good' },
                { level: 2, word: 'Fair' },
                { level: 1, word: 'Low' },
                { level: 0, word: 'No score' },
              ].map((entry) => (
                <li key={entry.word} className="flex items-center gap-1.5">
                  <Dot kind={entry.level === 3 ? 'good' : entry.level === 2 ? 'fair' : entry.level === 1 ? 'low' : 'empty'} size={10} />
                  {entry.word}
                </li>
              ))}
            </ul>
          </div>

          <MagicCard className="rounded-card bg-card p-4 [--background:var(--card)] md:p-5">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-caption font-medium tracking-caps text-mut uppercase">Last 365 days</span>
                <span className="text-sm text-mut">{counts.good + counts.fair + counts.low} scored</span>
              </div>

              <div
                role="group"
                tabIndex={0}
                aria-label="A year of readiness"
                aria-describedby={`${readoutId} ${hintId}`}
                onKeyDown={step}
                className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ac"
              >
                <ContributionGraph
                  data={data}
                  weekStart={1}
                  blockSize={BLOCK}
                  blockMargin={MARGIN}
                  blockRadius={BLOCK / 2}
                  fontSize={11}
                  maxLevel={MAX_LEVEL}
                  totalCount={counts.good + counts.fair + counts.low}
                  aria-hidden
                >
                  <ContributionGraphCalendar>
                    {({ activity, dayIndex, weekIndex }) => {
                      const day = daysByDate.get(activity.date);
                      const level = activity.level;
                      return (
                        <ContributionGraphBlock
                          activity={activity}
                          dayIndex={dayIndex}
                          weekIndex={weekIndex}
                          style={paint(level)}
                          onPointerEnter={() => setPicked(activity.date)}
                        >
                          {day && (
                            <title>{`${formatDayLong(day.date)}, ${READINESS_STATUS[day.readiness.status].spoken(day.readiness)}`}</title>
                          )}
                        </ContributionGraphBlock>
                      );
                    }}
                  </ContributionGraphCalendar>
                </ContributionGraph>
              </div>

              <p id={hintId} className="text-caption text-mut">
                Hover a dot, or focus the grid and use the arrow keys. Page Up and Page Down move a month. On a narrow
                screen, scroll the year sideways.
              </p>
            </div>
          </MagicCard>
        </div>
      </section>
    </FeatureReveal>
  );
}
