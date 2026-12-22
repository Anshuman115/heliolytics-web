'use client';

import { Dumbbell, Footprints } from 'lucide-react';
import type { DemoDataset } from '@shared/lib/demo';
import { dayAt } from '@shared/lib/dashboard/days';
import { clockTime, count, formatDayShort } from '@shared/lib/format';
import { Caption, Card } from '../chrome';

export type DayCardProps = {
  dataset: DemoDataset;
  day: string;
  isLatest: boolean;
  onOpenWorkout: (id: string) => void;
  onAdd: () => void;
};

type Row = { id: string; title: string; start: string; minutes: number; steps: number; kind: 'workout' | 'movement' };

function rowsFor(dataset: DemoDataset, day: string): Row[] {
  const record = dayAt(dataset.days, day);
  if (!record) return [];
  return [
    ...record.workouts.map((workout) => ({
      id: workout.id,
      title: workout.sport,
      start: workout.start,
      minutes: workout.durationMin,
      steps: workout.steps,
      kind: 'workout' as const,
    })),
    ...record.movement.map((move) => ({
      id: move.id,
      title: move.kind,
      start: move.start,
      minutes: move.durationMin,
      steps: move.steps,
      kind: 'movement' as const,
    })),
  ].sort((a, b) => a.start.localeCompare(b.start));
}

/** The day card: the day's calories and one row per activity. */
export function DayCard({ dataset, day, isLatest, onOpenWorkout, onAdd }: DayCardProps) {
  const record = dayAt(dataset.days, day);
  const rows = rowsFor(dataset, day);

  return (
    <Card aria-label="Activities" className="gap-2.5 px-3.5 py-3.5">
      <div className="flex h-[27px] items-center justify-between">
        <Caption>{isLatest ? 'Day' : 'Activities'}</Caption>
        <span className="text-caption text-mut">
          {record?.workoutCalories == null ? '—' : `${count(record.workoutCalories)} kcal`}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="flex min-h-[50px] items-center gap-2">
          <Footprints aria-hidden className="size-4 text-dim" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-label font-semibold text-ink">No activities</span>
            <span className="text-caption text-mut">Auto-detect is on</span>
          </div>
          <button
            type="button"
            onClick={onAdd}
            className="rounded-pill bg-ink px-2 py-0.5 text-caption font-bold text-bg outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            Add
          </button>
        </div>
      ) : (
        <ul className="flex flex-col">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => onOpenWorkout(row.id)}
                aria-label={`${row.title} at ${clockTime(row.start)}, ${row.minutes} minutes`}
                className="flex min-h-[30px] w-full items-center gap-2 py-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
              >
                {row.kind === 'workout' ? (
                  <Dumbbell aria-hidden className="size-3.5 text-acx" />
                ) : (
                  <Footprints aria-hidden className="size-3.5 text-acx" />
                )}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm leading-tight font-semibold text-ink">{row.title}</span>
                  <span className="truncate text-caption leading-tight text-mut">
                    {clockTime(row.start)}
                    {row.steps > 0 ? ` · ${count(row.steps)} steps` : ''}
                  </span>
                </span>
                <span className="text-caption text-mut">{row.minutes}m</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!isLatest && <span className="text-caption text-mut">{formatDayShort(day)}</span>}
    </Card>
  );
}
