'use client';

import { combineLoad, useDashboard } from '@shared/lib/dashboard/context';
import { dayAt, rangeDays } from '@shared/lib/dashboard/days';
import { formatDayLong } from '@shared/lib/format';
import { DayPickerCard } from './day-picker-card';
import { Loadable } from './loadable';
import { VitalsHeartRate, VitalsSeriesCharts, VitalsSkinTemperature } from './vitals-charts';
import { VitalsChips } from './vitals-chips';

/** The Vitals view: the selected day's numbers, then the day and range charts behind them. */
export function VitalsPanel({ dayPicker = false }: { dayPicker?: boolean }) {
  const { days, selection, load } = useDashboard();
  const { day, range, windowEnd } = selection;
  const selected = dayAt(days, day);
  const chips = (
    <Loadable state={load.daily} className="h-64">
      {selected && <VitalsChips day={selected} />}
    </Loadable>
  );

  return (
    <section aria-label="Vitals" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Vitals</h3>
        <span className="text-sm text-mut">{formatDayLong(day)}</span>
      </div>
      {dayPicker ? (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="min-w-0">
            <DayPickerCard />
          </div>
          <div className="min-w-0 *:h-full">{chips}</div>
        </div>
      ) : (
        chips
      )}
      <Loadable state={load.heartRate} className="h-64">
        {selected && <VitalsHeartRate day={selected} />}
      </Loadable>
      <Loadable state={load.daily} className="h-96">
        <VitalsSeriesCharts days={rangeDays(days, windowEnd, range)} windowEnd={windowEnd} />
      </Loadable>
      <Loadable state={combineLoad(load.daily, load.skinTemperature)} className="h-60">
        {selected && <VitalsSkinTemperature day={selected} />}
      </Loadable>
    </section>
  );
}
