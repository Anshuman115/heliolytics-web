'use client';

import { istStamp } from '@shared/lib/dates';
import { clockTime, formatDuration } from '@shared/lib/format';
import type { SleepSession } from '@shared/lib/health/types';
import { cn } from '@shared/lib/utils';
import { duration, totalAsleep } from './sleep-totals';

const STAGE_ROWS = [
  { key: 'light', label: 'Light', fill: 'bg-dl' },
  { key: 'deep', label: 'Deep', fill: 'bg-dg' },
  { key: 'rem', label: 'REM', fill: 'bg-df' },
  { key: 'wake', label: 'Awake', fill: 'bg-ac' },
] as const;

const clockOf = (time: number) => clockTime(istStamp(time));

/** The nap's four stages as short bars; the app's four-part strip, with its minutes beside each. */
function NapStages({ session }: { session: SleepSession }) {
  if (STAGE_ROWS.every((row) => session[row.key] === null)) {
    return <p className="text-sm text-mut">No stages were recorded.</p>;
  }
  const longest = Math.max(1, ...STAGE_ROWS.map((row) => session[row.key] ?? 0));
  return (
    <ul aria-label="Nap stages" className="flex flex-col gap-1">
      {STAGE_ROWS.map((row) => (
        <li key={row.label} className="grid grid-cols-[2.5rem_minmax(0,1fr)_3.5rem] items-center gap-2">
          <span className="text-caption text-mut">{row.label}</span>
          <span className="block h-1 overflow-hidden rounded-pill bg-well">
            <span
              className={cn('block h-full rounded-pill', row.fill)}
              style={{ width: `${Math.round(((session[row.key] ?? 0) / longest) * 100)}%` }}
            />
          </span>
          <span className="text-right text-caption font-bold tabular-nums text-ink">{duration(session[row.key])}</span>
        </li>
      ))}
    </ul>
  );
}

/** The night's naps, listed apart from the main session; naps carry no score. */
export function SleepNaps({ naps }: { naps: readonly SleepSession[] }) {
  const asleep = totalAsleep(naps);
  return (
    <section aria-label="Naps" className="flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Naps</h3>
        <span className="text-sm tabular-nums text-mut">
          {naps.length} {naps.length === 1 ? 'nap' : 'naps'}
          {asleep === null ? '' : ` · ${formatDuration(asleep)} asleep`}
        </span>
      </div>
      {naps.length === 0 ? (
        <p className="text-body text-mut">No naps this day.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {naps.map((nap) => (
            <li key={nap.start} className="flex flex-col gap-2 border-t border-line pt-3 first:border-t-0 first:pt-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body font-bold tabular-nums text-ink">
                  {clockOf(nap.start)} – {clockOf(nap.end)}
                </span>
                <span className="text-sm tabular-nums text-mut">{duration((nap.end - nap.start) / 60_000)}</span>
              </div>
              <NapStages session={nap} />
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-mut">Naps are listed apart from the main session and are not scored.</p>
    </section>
  );
}
