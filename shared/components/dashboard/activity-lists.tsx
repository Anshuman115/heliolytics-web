'use client';

import { ScrollArea } from '@shared/components/ui/scroll-area';
import { istStamp } from '@shared/lib/dates';
import { clockTime, count, formatDayShort, formatDuration } from '@shared/lib/format';
import type { ActivitySession } from '@shared/lib/health/types';

const clockOf = (time: number) => clockTime(istStamp(time));

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-caption tracking-caps text-mut uppercase">{label}</span>
      <span className="text-body font-bold tabular-nums text-ink">{value}</span>
    </div>
  );
}

const HEART_RATES = [
  { key: 'min', label: 'Min' },
  { key: 'average', label: 'Avg' },
  { key: 'max', label: 'Max' },
] as const;

function HeartRate({ heartRate }: { heartRate: ActivitySession['heartRate'] }) {
  const unknown = HEART_RATES.every(({ key }) => heartRate[key] === null);
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-mut">
      <span className="text-caption tracking-caps uppercase">Heart rate</span>
      {unknown ? (
        <span>Not recorded</span>
      ) : (
        <>
          {HEART_RATES.map(({ key, label }) => {
            const value = heartRate[key];
            return (
              <span key={key}>
                {label} <span className="font-bold tabular-nums text-ink">{value === null ? 'n/a' : Math.round(value)}</span>
              </span>
            );
          })}
          <span>bpm</span>
        </>
      )}
    </div>
  );
}

function SessionItem({ session, gap }: { session: ActivitySession; gap: 'gap-2' | 'gap-3' }) {
  const { minutes, calories, steps } = session;
  return (
    <li className={`flex flex-col ${gap} border-t border-line pt-3 first:border-t-0 first:pt-0`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-title font-bold text-ink">{session.title}</span>
        <span className="text-sm tabular-nums text-mut">
          {clockOf(session.start)} – {clockOf(session.end)}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Meta label="Duration" value={minutes === null ? 'n/a' : formatDuration(Math.round(minutes))} />
        <Meta label="Calories" value={calories === null ? 'n/a' : `${count(Math.round(calories))} kcal`} />
        <Meta label="Steps" value={steps === null ? 'n/a' : count(steps)} />
      </div>
      <HeartRate heartRate={session.heartRate} />
    </li>
  );
}

/** Recorded workouts for the selected day: time, duration, calories, steps and heart rate. */
export function WorkoutList({ workouts, date }: { workouts: readonly ActivitySession[]; date: string }) {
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
              <SessionItem key={workout.id} session={workout} gap="gap-3" />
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
export function MovementList({ movement }: { movement: readonly ActivitySession[] }) {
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
              <SessionItem key={item.id} session={item} gap="gap-2" />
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
