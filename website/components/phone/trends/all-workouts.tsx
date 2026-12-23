'use client';

import { useState } from 'react';
import { Dumbbell, Flower, Footprints, Mountain, Pencil, Plus, Route, Wind, type LucideIcon } from 'lucide-react';
import { Dot } from '@shared/components/dots/dot';
import { ScrollArea } from '@shared/components/ui/scroll-area';
import { addDays, type DemoDataset } from '@shared/lib/demo';
import { demoActions, useDemoDataset, useDemoState } from '@/lib/store';
import { rangeDays } from '@shared/lib/dashboard/days';
import { clockAt, clockTime, count, formatDayLong, formatDurationClock, minuteOf } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, Card, InstalledNote, Pill, ScreenBody, ScreenHeader } from '../chrome';

const WINDOW_DAYS = 30;
const RECENT_DOTS = 10;
const FILTERS = ['All', 'Run', 'Walk', 'Strength', 'Yoga'] as const;
type Filter = (typeof FILTERS)[number];

/** One list row: a recorded workout, or the strap's automatic Walk or Run detection. */
type WorkoutRow = {
  id: string;
  title: string;
  start: string;
  durationMin: number;
  calories: number;
  /** True for the strap's own Walk and Run detections, which the app marks Auto. */
  auto: boolean;
  date: string;
};

const FILTER_CAPTION: Record<Filter, string> = {
  All: 'RECORDED · 30 DAYS',
  Run: 'RUNS · 30 DAYS',
  Walk: 'WALKS · 30 DAYS',
  Strength: 'STRENGTH · 30 DAYS',
  Yoga: 'YOGA · 30 DAYS',
};

const FILTER_UNIT: Record<Filter, string> = {
  All: 'workouts',
  Run: 'runs',
  Walk: 'walks',
  Strength: 'strength',
  Yoga: 'yoga',
};

const SPORT_ICON: Record<string, LucideIcon> = {
  Run: Footprints,
  Walk: Footprints,
  Ride: Route,
  Swim: Wind,
  Strength: Dumbbell,
  Hike: Mountain,
  Yoga: Flower,
};

function rowsFor(dataset: DemoDataset, day: string, filter: Filter): WorkoutRow[] {
  const rows = rangeDays(dataset.days, day, WINDOW_DAYS).flatMap((entry): WorkoutRow[] => [
    ...entry.workouts.map((workout) => ({
      id: workout.id,
      title: workout.sport,
      start: workout.start,
      durationMin: workout.durationMin,
      calories: workout.calories,
      auto: false,
      date: entry.date,
    })),
    ...entry.movement.map((movement) => ({
      id: movement.id,
      title: movement.kind,
      start: movement.start,
      durationMin: movement.durationMin,
      calories: movement.calories,
      auto: true,
      date: entry.date,
    })),
  ]);
  return rows
    .filter((row) => filter === 'All' || row.title.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => b.start.localeCompare(a.start));
}

/** Workouts › All workouts: the last 30 days, newest first, with a sport filter. */
export function AllWorkoutsScreen({ onBack }: { onBack: (() => void) | null }) {
  const dataset = useDemoDataset();
  const day = useDemoState((state) => state.phone.day);
  const [filter, setFilter] = useState<Filter>('All');

  const rows = rowsFor(dataset, day, filter);
  const groups: { date: string; rows: WorkoutRow[] }[] = [];
  for (const row of rows) {
    const group = groups.at(-1);
    if (group && group.date === row.date) group.rows.push(row);
    else groups.push({ date: row.date, rows: [row] });
  }

  const recent = Array.from({ length: RECENT_DOTS }, (_, offset) => {
    const date = addDays(day, offset - (RECENT_DOTS - 1));
    return { date, has: rows.some((row) => row.date === date) };
  });

  const openEditor = () => demoActions.phonePush({ id: 'edit-workout' });

  return (
    <ScreenBody>
      <ScreenHeader
        title="Workouts"
        onBack={onBack}
        action={
          <button
            type="button"
            aria-label="Add workout"
            onClick={openEditor}
            className="flex size-7 items-center justify-center rounded-pill text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
          >
            <Plus aria-hidden className="size-4" />
          </button>
        }
      />

      <ScrollArea className="-mx-4 min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 px-4 pb-1">
          <Card className="gap-1.5 px-3.5 py-3">
            <Caption>{FILTER_CAPTION[filter]}</Caption>
            <div
              role="group"
              aria-label={`${rows.length} ${FILTER_UNIT[filter]} in the last 30 days`}
              className="flex items-end gap-1.5"
            >
              <PhoneNumber
                value={String(rows.length)}
                fontSize={34}
                label={`${rows.length} ${FILTER_UNIT[filter]}`}
                className="text-num-34 leading-none font-bold tracking-num text-ink"
              />
              <span className="pb-1 text-sm text-mut">{FILTER_UNIT[filter]}</span>
            </div>
            <div role="group" aria-label="Workout days over the last 10 days" className="flex items-center justify-between">
              {recent.map((entry) => (
                <span
                  key={entry.date}
                  role="img"
                  aria-label={`${formatDayLong(entry.date)}, ${entry.has ? 'workout' : 'no workout'}`}
                >
                  <Dot kind={entry.has ? 'good' : 'empty'} size={12} />
                </span>
              ))}
            </div>
          </Card>

          <div role="group" aria-label="Sport filter" className="flex flex-wrap gap-1.5">
            {FILTERS.map((entry) => (
              <button
                key={entry}
                type="button"
                aria-pressed={entry === filter}
                onClick={() => setFilter(entry)}
                className="h-7 rounded-pill bg-card px-3 text-sm font-semibold text-ink outline-none aria-pressed:bg-ink aria-pressed:text-card focus-visible:ring-2 focus-visible:ring-ac"
              >
                {entry}
              </button>
            ))}
          </div>

          {rows.length === 0 ? (
            <Card className="items-center gap-2 py-6 text-center">
              <span className="text-title font-bold text-ink">No workouts yet</span>
              <span className="text-body text-mut">Yours and the strap&apos;s show here.</span>
              <button
                type="button"
                onClick={openEditor}
                className="rounded-pill bg-ink px-3 py-1 text-caption font-bold text-bg outline-none focus-visible:ring-2 focus-visible:ring-ac"
              >
                Add one
              </button>
            </Card>
          ) : (
            <Card className="gap-1 px-3.5 py-3">
              {groups.map((group) => (
                <div key={group.date} className="flex flex-col gap-0.5">
                  <span className="pb-0.5 text-caption font-medium tracking-caps text-mut uppercase">
                    {formatDayLong(group.date).toUpperCase()}
                  </span>
                  {group.rows.map((row) => {
                    const span = `${clockTime(row.start)}–${clockAt(minuteOf(row.start) + row.durationMin)}`;
                    const duration = formatDurationClock(row.durationMin);
                    const SportIcon = SPORT_ICON[row.title] ?? Dumbbell;
                    return (
                      <div key={row.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => demoActions.phonePush({ id: 'workout', params: { id: row.id, day: row.date } })}
                          aria-label={`${row.title}${row.auto ? ' automatic' : ''}, ${formatDayLong(row.date)}, ${span}, ${duration}, ${count(row.calories)} kcal`}
                          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-tile py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
                        >
                          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-toggle bg-well">
                            <SportIcon className="size-4 text-acx" />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate text-body-lg leading-tight font-bold text-ink">{row.title}</span>
                              {row.auto && <Pill>Auto</Pill>}
                            </span>
                            <span className="truncate text-caption leading-tight text-mut">{span}</span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end">
                            <span className="text-body-lg leading-tight font-bold text-ink">{duration}</span>
                            <span className="text-caption leading-tight text-mut">{count(row.calories)} kcal</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${row.title} workout`}
                          onClick={openEditor}
                          className="flex size-6 shrink-0 items-center justify-center rounded-pill text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
                        >
                          <Pencil aria-hidden className="size-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </Card>
          )}
        </div>
      </ScrollArea>
      <InstalledNote sentence="Saving a workout happens in the installed app." />
    </ScreenBody>
  );
}
