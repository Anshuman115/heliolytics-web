'use client';

import type { SleepSession } from '@/lib/demo';
import { dayAt, rangeDays, useDemoDataset, useDemoState } from '@/lib/store';
import { DayPickerCard } from './day-picker-card';
import { formatDayShort, formatDuration } from './format';
import { SleepNaps } from './sleep-naps';
import { SleepNight } from './sleep-night';
import { SleepTrend } from './sleep-trend';

function asleepMinutes(session: SleepSession): number {
  return session.stages.deep + session.stages.light + session.stages.rem;
}

/** The day's sleep in three lines: the non-nap main session, the naps apart, and the whole day. */
function SleepDayTotal({ main, naps, date }: { main: SleepSession; naps: readonly SleepSession[]; date: string }) {
  const napMinutes = naps.reduce((sum, nap) => sum + asleepMinutes(nap), 0);
  const rows = [
    { label: 'Night sleep (no naps)', value: asleepMinutes(main) },
    { label: `Naps (${naps.length})`, value: napMinutes },
    { label: 'Whole day', value: asleepMinutes(main) + napMinutes },
  ];
  return (
    <section aria-label="Day total" className="flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Day total</h3>
        <span className="text-sm text-mut">{formatDayShort(date)}</span>
      </div>
      <dl className="flex flex-col gap-2">
        {rows.map((row, index) => (
          <div
            key={row.label}
            className={
              index === rows.length - 1
                ? 'flex items-baseline justify-between gap-3 border-t border-line pt-2'
                : 'flex items-baseline justify-between gap-3'
            }
          >
            <dt className="text-sm text-mut">{row.label}</dt>
            <dd className="text-body font-bold tabular-nums text-ink">{formatDuration(row.value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The Sleep view: main session, naps and day total for the selected night, then the range's trend. */
export function SleepPanel() {
  const dataset = useDemoDataset();
  const { day, range, windowEnd } = useDemoState((state) => state.dashboard);
  const selected = dayAt(dataset, day);
  const days = rangeDays(dataset, windowEnd, range);
  if (!selected) return null;
  const main = selected.sleep.main;

  return (
    <section aria-label="Sleep" className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          {main ? (
            <SleepNight session={main} date={selected.date} />
          ) : (
            <section aria-label="Night unavailable" className="flex flex-col gap-1 rounded-card bg-card p-5 md:p-6">
              <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Sleep</h3>
              <p className="text-title font-bold text-ink">No sleep recorded for this night.</p>
              <p className="text-body text-mut">
                The strap recorded no sleep stages for {formatDayShort(selected.date)}, so there is no cycle to draw and no
                stage breakdown. Nothing is filled in from a neighbouring night.
              </p>
            </section>
          )}
          <SleepTrend days={days} windowEnd={windowEnd} />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <DayPickerCard />
          {main && <SleepNaps naps={selected.sleep.naps} />}
          {main && <SleepDayTotal main={main} naps={selected.sleep.naps} date={selected.date} />}
        </div>
      </div>
    </section>
  );
}
