'use client';

import { useState } from 'react';
import { ChevronLeft, Dumbbell, Flower, Footprints, Hammer, Mountain, Pencil, Plus, Route, Wind, X, type LucideIcon } from 'lucide-react';
import { Dot } from '@/components/dots/dot';
import { ScrollArea } from '@/components/ui/scroll-area';
import { addDays, type DemoDataset, type Workout } from '@/lib/demo';
import { demoActions, rangeDays, useDemoDataset, useDemoState } from '@/lib/store';
import { clockTime, count, formatDayLong } from '@/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, TodayCard } from '../today/today-card';

const WINDOW_DAYS = 30;
const RECENT_DOTS = 10;
const FILTERS = ['All', 'Run', 'Walk', 'Strength', 'Yoga'] as const;
type Filter = (typeof FILTERS)[number];

type WorkoutRow = { workout: Workout; date: string };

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

function wallClock(total: number): string {
  const local = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(local / 60)).padStart(2, '0')}:${String(local % 60).padStart(2, '0')}`;
}

function endClock(start: string, minutes: number): string {
  return wallClock(Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16)) + minutes);
}

function durationText(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours}:${String(rest).padStart(2, '0')}:00` : `${minutes}:00`;
}

function rowsFor(dataset: DemoDataset, day: string, filter: Filter): WorkoutRow[] {
  const rows = rangeDays(dataset, day, WINDOW_DAYS).flatMap((entry) =>
    entry.workouts.map((workout) => ({ workout, date: entry.date })),
  );
  return rows
    .filter((row) => filter === 'All' || row.workout.sport.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => b.workout.start.localeCompare(a.workout.start));
}

/** Workouts › All workouts: the last 30 days, newest first, with a sport filter. */
export function AllWorkoutsScreen({ onBack }: { onBack: (() => void) | null }) {
  const dataset = useDemoDataset();
  const day = useDemoState((state) => state.phone.day);
  const [filter, setFilter] = useState<Filter>('All');
  const [note, setNote] = useState(false);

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

  return (
    <div className="flex h-full flex-col gap-2.5 bg-bg px-4 pt-13 pb-3">
      <header className="flex h-7 items-center justify-between gap-1">
        <div className="flex min-w-0 items-center">
          {onBack && (
            <button type="button" aria-label="Back" onClick={onBack} className="-ml-1 flex size-7 items-center justify-center rounded-pill text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac">
              <ChevronLeft aria-hidden className="size-4" />
            </button>
          )}
          <p className="truncate text-title font-bold text-ink">Workouts</p>
        </div>
        <button
          type="button"
          aria-label="Add workout"
          onClick={() => setNote(true)}
          className="flex size-7 items-center justify-center rounded-pill text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </header>

      {note && (
        <div role="status" className="flex items-start gap-2 rounded-card bg-card px-3 py-2.5">
          <Hammer aria-hidden className="mt-0.5 size-3.5 shrink-0 text-acx" />
          <p className="min-w-0 flex-1 text-caption text-mut">
            <span className="font-bold text-ink">In the installed app.</span> Adding and editing a workout works there.
          </p>
          <button
            type="button"
            aria-label="Dismiss note"
            onClick={() => setNote(false)}
            className="flex size-4 shrink-0 items-center justify-center rounded-pill text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
          >
            <X aria-hidden className="size-3" />
          </button>
        </div>
      )}

      <ScrollArea className="-mx-4 min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 px-4 pb-1">
          <TodayCard className="gap-1.5 px-3.5 py-3">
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
          </TodayCard>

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
            <TodayCard className="items-center gap-2 py-6 text-center">
              <span className="text-title font-bold text-ink">No workouts yet</span>
              <span className="text-body text-mut">Yours and the strap&apos;s show here.</span>
              <button
                type="button"
                onClick={() => setNote(true)}
                className="rounded-pill bg-ink px-3 py-1 text-caption font-bold text-bg outline-none focus-visible:ring-2 focus-visible:ring-ac"
              >
                Add one
              </button>
            </TodayCard>
          ) : (
            <TodayCard className="gap-1 px-3.5 py-3">
              {groups.map((group) => (
                <div key={group.date} className="flex flex-col gap-0.5">
                  <span className="pb-0.5 text-caption font-medium tracking-caps text-mut uppercase">
                    {formatDayLong(group.date).toUpperCase()}
                  </span>
                  {group.rows.map(({ workout, date }) => {
                    const span = `${clockTime(workout.start)}–${endClock(workout.start, workout.durationMin)}`;
                    const duration = durationText(workout.durationMin);
                    const SportIcon = SPORT_ICON[workout.sport] ?? Dumbbell;
                    return (
                      <div key={workout.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => demoActions.phonePush({ id: 'workout', params: { id: workout.id, day: date } })}
                          aria-label={`${workout.sport}, ${formatDayLong(date)}, ${span}, ${duration}, ${count(workout.calories)} kcal`}
                          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-tile py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
                        >
                          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-toggle bg-well">
                            <SportIcon className="size-4 text-acx" />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-body-lg leading-tight font-bold text-ink">{workout.sport}</span>
                            <span className="truncate text-caption leading-tight text-mut">{span}</span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end">
                            <span className="text-body-lg leading-tight font-bold text-ink">{duration}</span>
                            <span className="text-caption leading-tight text-mut">{count(workout.calories)} kcal</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${workout.sport} workout`}
                          onClick={() => setNote(true)}
                          className="flex size-6 shrink-0 items-center justify-center rounded-pill text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
                        >
                          <Pencil aria-hidden className="size-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </TodayCard>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
