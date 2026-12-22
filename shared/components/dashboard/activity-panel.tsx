'use client';

import { dayAt, rangeDays, useDemoDataset, useDemoState } from '@shared/lib/store';
import { ActivityChart } from './activity-chart';
import { MovementList, WorkoutList } from './activity-lists';
import { DayPickerCard } from './day-picker-card';

/** The Activity view: recorded workouts and automatic movement for the day, then the range's duration chart. */
export function ActivityPanel() {
  const dataset = useDemoDataset();
  const { day, range, windowEnd } = useDemoState((state) => state.dashboard);
  const selected = dayAt(dataset, day);
  const days = rangeDays(dataset, windowEnd, range);
  if (!selected) return null;

  return (
    <section aria-label="Activity" className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <DayPickerCard />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <WorkoutList workouts={selected.workouts} date={selected.date} />
          <MovementList movement={selected.movement} />
        </div>
      </div>
      <ActivityChart days={days} windowEnd={windowEnd} />
    </section>
  );
}
