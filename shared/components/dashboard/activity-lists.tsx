'use client';

import { ScrollArea } from '@shared/components/ui/scroll-area';
import { type Movement, type Workout } from '@shared/lib/demo';
import { clockAt, count, formatDayShort, formatDuration, minuteOf } from '@shared/lib/format';

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-caption tracking-caps text-mut uppercase">{label}</span>
      <span className="text-body font-bold tabular-nums text-ink">{value}</span>
    </div>
  );
}

/** Recorded workouts for the selected day: time, duration, calories, steps and heart rate. */
export function WorkoutList({ workouts, date }: { workouts: readonly Workout[]; date: string }) {
  return (
    <section aria-label="Recorded workouts" className="flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Recorded workouts</h3>
        <span className="text-sm text-mut">
          {workouts.length === 0 ? 'None this day' : `${workouts.length} on ${formatDayShort(date)}`}
        </span>
      </div>
      {workouts.length === 0 ? (
        <p className="text-body text-mut">
          No workouts recorded on this day. Automatic movement is listed apart and still counts toward the day.
        </p>
      ) : (
        <ScrollArea className="max-h-[24rem]">
          <ul aria-label="Recorded workouts" className="flex flex-col gap-3 pr-1">
            {workouts.map((workout) => (
              <li
                key={workout.id}
                className="flex flex-col gap-3 border-t border-line pt-3 first:border-t-0 first:pt-0"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-title font-bold text-ink">{workout.sport}</span>
                  <span className="text-sm tabular-nums text-mut">
                    {clockAt(minuteOf(workout.start))} – {clockAt(minuteOf(workout.start) + workout.durationMin)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Meta label="Duration" value={formatDuration(workout.durationMin)} />
                  <Meta label="Calories" value={`${count(workout.calories)} kcal`} />
                  <Meta label="Steps" value={count(workout.steps)} />
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-mut">
                  <span className="text-caption tracking-caps uppercase">Heart rate</span>
                  <span>
                    Min <span className="font-bold tabular-nums text-ink">{workout.hr.min}</span>
                  </span>
                  <span>
                    Avg <span className="font-bold tabular-nums text-ink">{workout.hr.avg}</span>
                  </span>
                  <span>
                    Max <span className="font-bold tabular-nums text-ink">{workout.hr.max}</span>
                  </span>
                  <span>bpm</span>
                </div>
              </li>
            ))}
          </ul>
        </ScrollArea>
      )}
      {workouts.length > 0 && (
        <p className="text-sm text-mut">Calories cover this workout only; they are not the day&apos;s total burn.</p>
      )}
    </section>
  );
}

/** The strap's own Walk or Run detection, apart from recorded workouts: time, steps, calories and heart rate. */
export function MovementList({ movement }: { movement: readonly Movement[] }) {
  return (
    <section aria-label="Automatic movement" className="flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Automatic movement</h3>
        <span className="text-sm text-mut">{movement.length === 0 ? 'None this day' : `${movement.length} this day`}</span>
      </div>
      {movement.length === 0 ? (
        <p className="text-body text-mut">No automatic movement recorded on this day.</p>
      ) : (
        <ScrollArea className="max-h-[24rem]">
          <ul aria-label="Automatic movement" className="flex flex-col gap-3 pr-1">
            {movement.map((item) => (
              <li key={item.id} className="flex flex-col gap-2 border-t border-line pt-3 first:border-t-0 first:pt-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-title font-bold text-ink">{item.kind}</span>
                  <span className="text-sm tabular-nums text-mut">
                    {clockAt(minuteOf(item.start))} – {clockAt(minuteOf(item.start) + item.durationMin)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Meta label="Duration" value={formatDuration(item.durationMin)} />
                  <Meta label="Calories" value={`${count(item.calories)} kcal`} />
                  <Meta label="Steps" value={count(item.steps)} />
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-mut">
                  <span className="text-caption tracking-caps uppercase">Heart rate</span>
                  <span>
                    Min <span className="font-bold tabular-nums text-ink">{item.hr.min}</span>
                  </span>
                  <span>
                    Avg <span className="font-bold tabular-nums text-ink">{item.hr.avg}</span>
                  </span>
                  <span>
                    Max <span className="font-bold tabular-nums text-ink">{item.hr.max}</span>
                  </span>
                  <span>bpm</span>
                </div>
              </li>
            ))}
          </ul>
        </ScrollArea>
      )}
      {movement.length > 0 && (
        <p className="text-sm text-mut">
          Automatic movement is the strap&apos;s own Walk or Run detection, listed apart from recorded workouts. It still
          counts toward the day.
        </p>
      )}
    </section>
  );
}
