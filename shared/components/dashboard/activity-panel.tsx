'use client';

import { combineLoad, useDashboard } from '@shared/lib/dashboard/context';
import { dayAt, rangeDays } from '@shared/lib/dashboard/days';
import { ActivityChart } from './activity-chart';
import { MovementList, WorkoutList } from './activity-lists';
import { DayPickerCard } from './day-picker-card';
import { Loadable } from './loadable';

/** The Activity view: recorded workouts and automatic movement for the day, then the range's duration chart. */
export function ActivityPanel() {
  const { days, selection, load } = useDashboard();
  const { day, range, windowEnd } = selection;
  const selected = dayAt(days, day);

  return (
    <section aria-label="Activity" className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <Loadable state={load.daily} className="h-80">
            <DayPickerCard />
          </Loadable>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <Loadable state={load.activities} className="h-96">
            {selected && (
              <>
                <WorkoutList workouts={selected.workouts} date={selected.date} />
                <MovementList movement={selected.movement} />
              </>
            )}
          </Loadable>
        </div>
      </div>
      <Loadable state={combineLoad(load.daily, load.activities)} className="h-60">
        <ActivityChart days={rangeDays(days, windowEnd, range)} windowEnd={windowEnd} />
      </Loadable>
    </section>
  );
}
