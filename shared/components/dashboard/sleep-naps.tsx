'use client';

import type { SleepSession } from '@shared/lib/demo';
import { clockTime, formatDuration } from '@shared/lib/format';
import { cn } from '@shared/lib/utils';
import { asleepMinutes } from '@shared/lib/views/day/helpers';

const STAGE_ROWS: { label: string; fill: string; pick: (session: SleepSession) => number }[] = [
  { label: 'Light', fill: 'bg-dl', pick: (session) => session.stages.light },
  { label: 'Deep', fill: 'bg-dg', pick: (session) => session.stages.deep },
  { label: 'REM', fill: 'bg-df', pick: (session) => session.stages.rem },
  { label: 'Awake', fill: 'bg-ac', pick: (session) => session.stages.wake },
];

/** The nap's four stages as short bars; the app's four-part strip, with its minutes beside each. */
function NapStages({ session }: { session: SleepSession }) {
  const rows = STAGE_ROWS.map((row) => ({ label: row.label, fill: row.fill, minutes: row.pick(session) }));
  const longest = Math.max(1, ...rows.map((row) => row.minutes));
  return (
    <ul aria-label="Nap stages" className="flex flex-col gap-1">
      {rows.map((row) => (
        <li key={row.label} className="grid grid-cols-[2.5rem_minmax(0,1fr)_3.5rem] items-center gap-2">
          <span className="text-caption text-mut">{row.label}</span>
          <span className="block h-1 overflow-hidden rounded-pill bg-well">
            <span
              className={cn('block h-full rounded-pill', row.fill)}
              style={{ width: `${Math.round((row.minutes / longest) * 100)}%` }}
            />
          </span>
          <span className="text-right text-caption font-bold tabular-nums text-ink">{formatDuration(row.minutes)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The night's naps, listed apart from the main session; naps carry no score. */
export function SleepNaps({ naps }: { naps: readonly SleepSession[] }) {
  const asleep = naps.reduce((sum, nap) => sum + asleepMinutes(nap), 0);
  return (
    <section aria-label="Naps" className="flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Naps</h3>
        <span className="text-sm tabular-nums text-mut">
          {naps.length} {naps.length === 1 ? 'nap' : 'naps'} · {formatDuration(asleep)} asleep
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
                  {clockTime(nap.start)} – {clockTime(nap.end)}
                </span>
                <span className="text-sm tabular-nums text-mut">{formatDuration(nap.timeInBed)}</span>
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
