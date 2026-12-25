'use client';

import { combineLoad, useDashboard } from '@shared/lib/dashboard/context';
import { dayAt, overviewAverages, rangeDays } from '@shared/lib/dashboard/days';
import { ContributorsCard } from './contributors-card';
import { DailyRead } from './daily-read';
import { DayPickerCard } from './day-picker-card';
import { Loadable } from './loadable';
import { NightReadingsCard } from './night-readings-card';
import { OverviewCharts } from './overview-charts';
import { ReadinessHero } from './readiness-hero';
import { StatGrid } from './stat-grid';

/** The Overview view: every value comes from the days for the current selection. */
export function OverviewPanel() {
  const { days, selection, numberStyle, load } = useDashboard();
  const { day, range, windowEnd } = selection;
  const selected = dayAt(days, day);
  const inRange = rangeDays(days, windowEnd, range);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <Loadable state={load.daily} className="h-52">
            {selected && <ReadinessHero day={selected} numberStyle={numberStyle} />}
          </Loadable>
          <Loadable state={load.daily} className="h-96">
            {selected && <ContributorsCard day={selected} />}
            {selected && <NightReadingsCard day={selected} />}
          </Loadable>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <Loadable state={combineLoad(load.daily, load.sleep)} className="h-36">
            {selected && <DailyRead day={selected} />}
          </Loadable>
          <DayPickerCard />
          <Loadable state={load.daily} className="h-72">
            {selected && (
              <StatGrid
                averages={overviewAverages(inRange)}
                sleepLoad={combineLoad(load.daily, load.sleep)}
                day={selected}
                range={range}
                windowEnd={windowEnd}
              />
            )}
          </Loadable>
        </div>
      </div>
      <Loadable state={load.daily} className="h-56">
        <OverviewCharts days={inRange} windowEnd={windowEnd} />
      </Loadable>
    </div>
  );
}
