'use client';

import { dayAt, overviewAverages, rangeDays, useDemoDataset, useDemoState } from '@shared/lib/store';
import { ContributorsCard } from './contributors-card';
import { DailyRead } from './daily-read';
import { DayPickerCard } from './day-picker-card';
import { OverviewCharts } from './overview-charts';
import { ReadinessHero } from './readiness-hero';
import { StatGrid } from './stat-grid';

/** The Overview view: every value comes from the dataset for the current selection. */
export function OverviewPanel() {
  const dataset = useDemoDataset();
  const { day, range, windowEnd } = useDemoState((state) => state.dashboard);
  const selected = dayAt(dataset, day);
  const days = rangeDays(dataset, windowEnd, range);
  if (!selected) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <ReadinessHero day={selected} />
          <ContributorsCard day={selected} />
          <DailyRead day={selected} />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <DayPickerCard />
          <StatGrid averages={overviewAverages(days)} day={selected} range={range} windowEnd={windowEnd} />
        </div>
      </div>
      <OverviewCharts days={days} windowEnd={windowEnd} />
    </div>
  );
}
