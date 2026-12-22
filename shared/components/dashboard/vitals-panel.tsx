'use client';

import { dayAt, rangeDays, useDemoDataset, useDemoState } from '@shared/lib/store';
import { nightVitalsView } from '@shared/lib/views/day/night-vitals';
import { formatDayLong } from '@shared/lib/format';
import { VitalsHeartRate, VitalsSeriesCharts, VitalsSkinTemperature } from './vitals-charts';
import { VitalsChips } from './vitals-chips';

/** The Vitals view: the selected day's numbers, then the day and range charts behind them. */
export function VitalsPanel() {
  const dataset = useDemoDataset();
  const { day, range, windowEnd } = useDemoState((state) => state.dashboard);
  const selected = dayAt(dataset, day);
  const days = rangeDays(dataset, windowEnd, range);
  if (!selected) return null;
  const vitals = nightVitalsView(dataset, day);

  return (
    <section aria-label="Vitals" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Vitals</h3>
        <span className="text-sm text-mut">{formatDayLong(selected.date)}</span>
      </div>
      <VitalsChips day={selected} vitals={vitals.status === 'ok' ? vitals.value : null} />
      <VitalsHeartRate day={selected} />
      <VitalsSeriesCharts days={days} windowEnd={windowEnd} />
      <VitalsSkinTemperature day={selected} />
    </section>
  );
}
