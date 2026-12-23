'use client';

import { combineLoad, useDashboard } from '@shared/lib/dashboard/context';
import { dayAt, rangeDays } from '@shared/lib/dashboard/days';
import { formatDayShort } from '@shared/lib/format';
import type { SleepSession } from '@shared/lib/health/types';
import { DayPickerCard } from './day-picker-card';
import { Loadable } from './loadable';
import { SleepNaps } from './sleep-naps';
import { SleepNight } from './sleep-night';
import { duration, totalAsleep } from './sleep-totals';
import { SleepTrend } from './sleep-trend';

/** The day's sleep in three lines: the non-nap main session, the naps apart, and the whole day. */
function SleepDayTotal({ main, naps, date }: { main: SleepSession; naps: readonly SleepSession[]; date: string }) {
  const rows = [
    { label: 'Night sleep (no naps)', value: totalAsleep([main]) },
    { label: `Naps (${naps.length})`, value: totalAsleep(naps) },
    { label: 'Whole day', value: totalAsleep([main, ...naps]) },
  ];
  return (
    <section aria-label="Day total" className="flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Day total</h3>
        <span className="text-sm text-mut">{formatDayShort(date)}</span>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((row, index) => (
          <dl
            key={row.label}
            className={
              index === rows.length - 1
                ? 'flex items-baseline justify-between gap-3 border-t border-line pt-2'
                : 'flex items-baseline justify-between gap-3'
            }
          >
            <dt className="text-sm text-mut">{row.label}</dt>
            <dd className="text-body font-bold tabular-nums text-ink">{duration(row.value)}</dd>
          </dl>
        ))}
      </div>
    </section>
  );
}

/** The Sleep view: main session, naps and day total for the selected night, then the range's trend. */
export function SleepPanel() {
  const { days, selection, load } = useDashboard();
  const { day, range, windowEnd } = selection;
  const selected = dayAt(days, day);
  const main = selected?.sleep.main;

  return (
    <section aria-label="Sleep" className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          {/* Time in bed and efficiency come with the daily group. */}
          <Loadable state={combineLoad(load.daily, load.sleep)} className="h-96">
            {selected &&
              (main ? (
                <SleepNight session={main} date={selected.date} />
              ) : (
                <section aria-label="Night unavailable" className="flex flex-col gap-1 rounded-card bg-card p-5 md:p-6">
                  <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Sleep</h3>
                  <p className="text-title font-bold text-ink">No sleep recorded for this night.</p>
                  <p className="text-body text-mut">
                    The strap recorded no main sleep for {formatDayShort(selected.date)}, so there is no cycle to draw and no
                    stage breakdown. Nothing is filled in from a neighbouring night.
                  </p>
                </section>
              ))}
          </Loadable>
          <Loadable state={load.sleep} className="h-60">
            <SleepTrend days={rangeDays(days, windowEnd, range)} windowEnd={windowEnd} />
          </Loadable>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <DayPickerCard />
          {selected && (main || selected.sleep.naps.length > 0) && (
            <Loadable state={load.sleep}>
              <SleepNaps naps={selected.sleep.naps} />
              {main && <SleepDayTotal main={main} naps={selected.sleep.naps} date={selected.date} />}
            </Loadable>
          )}
        </div>
      </div>
    </section>
  );
}
