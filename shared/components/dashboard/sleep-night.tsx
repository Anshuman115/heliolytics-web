'use client';

import { Hypnogram, stageTimeline } from '@shared/components/charts/hypnogram';
import type { SleepSession } from '@shared/lib/demo';
import { clockTime, formatDayShort, formatDuration, splitMinutes } from '@shared/lib/format';
import { cn } from '@shared/lib/utils';
import { asleepMinutes } from '@shared/lib/views/day/helpers';
import { TriangleAlert } from 'lucide-react';
import { Value } from './value';

type StageRow = { label: string; minutes: number; fill: string };

const STAGE_ROWS: { label: string; fill: string; pick: (session: SleepSession) => number }[] = [
  { label: 'Deep', fill: 'bg-dg', pick: (session) => session.stages.deep },
  { label: 'REM', fill: 'bg-df', pick: (session) => session.stages.rem },
  { label: 'Light', fill: 'bg-dl', pick: (session) => session.stages.light },
  { label: 'Awake', fill: 'bg-ac', pick: (session) => session.stages.wake },
];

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
  const rows: StageRow[] = STAGE_ROWS.map((row) => ({ label: row.label, fill: row.fill, minutes: row.pick(session) }));
  const longest = Math.max(1, ...rows.map((row) => row.minutes));
  const asleep = asleepMinutes(session);
  const { hours, minutes } = splitMinutes(asleep);
  const { cutAt } = stageTimeline(session);

  return (
    <section aria-label="Main session" className="flex min-w-0 flex-col gap-4 rounded-card bg-card p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="flex flex-col gap-1">
          <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Main session</h3>
          <p className="flex items-baseline gap-1.5 text-num-34 leading-none font-bold tracking-num text-ink">
            <Value value={hours} />
            <span className="text-body font-medium tracking-normal text-mut">h</span>
            <Value value={minutes} />
            <span className="text-body font-medium tracking-normal text-mut">m</span>
          </p>
          <span className="text-sm text-mut">Asleep, no naps</span>
        </div>
        <div className="flex flex-col items-end gap-1 text-sm text-mut">
          <span className="font-medium text-ink">{formatDayShort(date)}</span>
          <span className="tabular-nums">
            {clockTime(session.start)} – {clockTime(session.end)}
          </span>
          <span>{session.efficiency}% efficient</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-lg bg-well px-3 py-2.5">
        <Meta label="Time in bed" value={formatDuration(session.timeInBed)} />
        <Meta label="Efficiency" value={`${session.efficiency}%`} />
        <Meta label="Awake" value={formatDuration(session.stages.wake)} />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-caption font-medium tracking-caps text-mut uppercase">Sleep cycle</span>
          <span className="text-sm tabular-nums text-mut">
            {clockTime(session.start)} – {cutAt ?? clockTime(session.end)}
          </span>
        </div>
        <Hypnogram session={session} />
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
        {rows.map((row) => (
          <li key={row.label} className="grid grid-cols-[3rem_minmax(0,1fr)_4.5rem] items-center gap-3">
            <span className="text-sm text-mut">{row.label}</span>
            <span className="block h-2 overflow-hidden rounded-pill bg-well">
              <span
                className={cn('block h-full rounded-pill', row.fill)}
                style={{ width: `${Math.round((row.minutes / longest) * 100)}%` }}
              />
            </span>
            <span className="text-right text-sm font-bold tabular-nums text-ink">{formatDuration(row.minutes)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
