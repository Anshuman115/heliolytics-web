'use client';

import { Hypnogram, stageTimeline } from '@shared/components/charts/hypnogram';
import { istStamp } from '@shared/lib/dates';
import { clockTime, formatDayShort, splitMinutes } from '@shared/lib/format';
import type { SleepSession } from '@shared/lib/health/types';
import { cn } from '@shared/lib/utils';
import { TriangleAlert } from 'lucide-react';
import { duration } from './sleep-totals';
import { Value } from './value';

const STAGE_ROWS = [
  { key: 'deep', label: 'Deep', fill: 'bg-dg' },
  { key: 'rem', label: 'REM', fill: 'bg-df' },
  { key: 'light', label: 'Light', fill: 'bg-dl' },
  { key: 'wake', label: 'Awake', fill: 'bg-ac' },
] as const;

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption font-medium tracking-caps text-mut uppercase">{label}</span>
      <span className="text-body font-bold tabular-nums text-ink">{value}</span>
    </div>
  );
}

/** The selected night's main session: stages, cycle strip, efficiency and the truncation note. */
export function SleepNight({ session, date }: { session: SleepSession; date: string }) {
  const longest = Math.max(1, ...STAGE_ROWS.map((row) => session[row.key] ?? 0));
  const asleep = session.asleep === null ? null : splitMinutes(Math.round(session.asleep));
  const efficiency = session.efficiency === null ? null : Math.round(session.efficiency);
  const { cutAt } = stageTimeline(session);
  const start = clockTime(istStamp(session.start));
  const end = clockTime(istStamp(session.end));

  return (
    <section aria-label="Main session" className="flex min-w-0 flex-col gap-4 rounded-card bg-card p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="flex flex-col gap-1">
          <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Main session</h3>
          <p className="flex items-baseline gap-1.5 text-num-34 leading-none font-bold tracking-num text-ink">
            <Value value={asleep?.hours ?? null} />
            <span className="text-body font-medium tracking-normal text-mut">h</span>
            <Value value={asleep?.minutes ?? null} />
            <span className="text-body font-medium tracking-normal text-mut">m</span>
          </p>
          <span className="text-sm text-mut">Asleep, naps not counted</span>
        </div>
        <div className="flex flex-col items-end gap-1 text-sm text-mut">
          <span className="font-medium text-ink">{formatDayShort(date)}</span>
          <span className="tabular-nums">
            {start} – {end}
          </span>
          {efficiency !== null && <span>{efficiency}% efficient</span>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-lg bg-well px-3 py-2.5">
        <Meta label="Time in bed" value={duration(session.timeInBed)} />
        <Meta label="Efficiency" value={efficiency === null ? 'n/a' : `${efficiency}%`} />
        <Meta label="Awake" value={duration(session.wake)} />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-caption font-medium tracking-caps text-mut uppercase">Sleep cycle</span>
          <span className="text-sm tabular-nums text-mut">
            {start} – {cutAt ?? end}
          </span>
        </div>
        {session.stages.length > 0 ? <Hypnogram session={session} /> : <p className="text-sm text-mut">No stages were recorded.</p>}
        {session.truncated && cutAt && (
          <p className="flex items-start gap-2 text-sm text-mut">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-acx" />
            <span>
              <span className="font-medium text-ink">Stage timeline ends {cutAt}.</span> The strap recorded only part of this
              night, so the cycle covers less time than the session.
            </span>
          </p>
        )}
      </div>

      <ul aria-label="Stage breakdown" className="flex flex-col gap-2">
        {STAGE_ROWS.map((row) => (
          <li key={row.label} className="grid grid-cols-[3rem_minmax(0,1fr)_4.5rem] items-center gap-3">
            <span className="text-sm text-mut">{row.label}</span>
            <span className="block h-2 overflow-hidden rounded-pill bg-well">
              <span
                className={cn('block h-full rounded-pill', row.fill)}
                style={{ width: `${Math.round(((session[row.key] ?? 0) / longest) * 100)}%` }}
              />
            </span>
            <span className="text-right text-sm font-bold tabular-nums text-ink">{duration(session[row.key])}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
