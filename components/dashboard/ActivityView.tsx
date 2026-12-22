import type { Activity, DayMetric } from '@/lib/api/types';
import { formatDayKey } from '@/lib/dates';
import { ActivitySessionsList } from './ActivitySessionsList';
import { StepsChart } from './charts/StepsChart';
import { WorkoutsChart } from './charts/WorkoutsChart';

export function ActivityView({
  dayKey,
  days,
  activities,
}: {
  dayKey: string | null;
  days: DayMetric[];
  activities: Activity[];
}) {
  return (
    <>
      <div className="mb-5">
        <p className="eyebrow mb-1">Movement</p>
        <h2 className="text-2xl font-black tracking-tight text-white">Activity with context</h2>
        <p className="mt-1 text-sm text-slate-400">
          {dayKey === null ? 'No day selected.' : `${formatDayKey(dayKey, 'long')} is the selected day; the charts cover the visible range.`}
        </p>
      </div>
      <div className="mb-6 grid gap-4 fade-up lg:grid-cols-2">
        <StepsChart days={days} />
        <WorkoutsChart activities={activities} />
      </div>

      <div className="fade-up">
        <ActivitySessionsList activities={activities} kind="workout" />
        <ActivitySessionsList activities={activities} kind="auto" />
      </div>
    </>
  );
}
