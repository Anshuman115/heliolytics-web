'use client';

import type { ReactNode } from 'react';
import type { LoadState } from '@shared/lib/dashboard/context';
import type { OverviewAverages } from '@shared/lib/dashboard/days';
import { formatDayShort, splitMinutes } from '@shared/lib/format';
import type { HealthDay } from '@shared/lib/health/types';
import { Loadable } from './loadable';
import { Value } from './value';

function Stat({ label, spoken, children }: { label: string; spoken: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={`${label}: ${spoken}`} className="flex min-w-0 flex-col gap-2 rounded-card bg-card p-4">
      <span className="text-caption font-medium tracking-caps text-mut uppercase">{label}</span>
      <span className="flex items-baseline gap-1.5 text-num-28 leading-none sm:text-h1 xl:text-num-28 font-bold tracking-num text-ink">{children}</span>
    </div>
  );
}

function Unit({ children }: { children: ReactNode }) {
  return <span className="text-sm font-medium tracking-normal whitespace-nowrap text-mut">{children}</span>;
}

/** A single number with its unit; a null reads "n/a" with no unit. */
function Measure({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return (
    <Stat label={label} spoken={value === null ? 'n/a' : `${value} ${unit}`}>
      <Value value={value} />
      {value !== null && <Unit>{unit}</Unit>}
    </Stat>
  );
}

/** Averages over the selected range, then the selected day's PAI, TRIMP and workout calories. */
export function StatGrid({
  averages,
  sleepLoad,
  day,
  range,
  windowEnd,
}: {
  averages: OverviewAverages;
  sleepLoad: LoadState;
  day: HealthDay;
  range: number;
  windowEnd: string;
}) {
  const sleep = averages.sleepMinutes === null ? null : splitMinutes(averages.sleepMinutes);
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-caption font-medium tracking-caps text-mut uppercase">
        Average over {range} days to {formatDayShort(windowEnd)}
      </h3>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Measure label="Avg steps" value={averages.steps} unit="/ day" />
        <Measure label="Avg readiness" value={averages.readiness} unit="of 100" />
        <Loadable state={sleepLoad} className="min-h-24">
        <Stat label="Avg sleep" spoken={sleep ? `${sleep.hours} h ${sleep.minutes} min` : 'n/a'}>
          {sleep ? (
            <>
              <Value value={sleep.hours} />
              <Unit>h</Unit>
              <Value value={sleep.minutes} />
              <Unit>m</Unit>
            </>
          ) : (
            <Value value={null} />
          )}
        </Stat>
        </Loadable>
        <Measure label="Avg stress" value={averages.stress} unit="of 100" />
      </div>

      <h3 className="mt-2 text-caption font-medium tracking-caps text-mut uppercase">Selected day · {formatDayShort(day.date)}</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Measure label="PAI" value={day.pai} unit="pts" />
        <Measure label="Training load" value={day.trainingLoad === null ? null : Math.round(day.trainingLoad)} unit="TRIMP" />
        <Measure label="Workout calories" value={day.workoutCalories} unit="kcal" />
      </div>
      <p className="text-sm text-mut">
        PAI is a device activity goal scored out of 100 points, not a readiness score. Training load is TRIMP from recorded heart rate.
        Workout calories cover recorded workouts only, not total daily burn.
      </p>
    </div>
  );
}
