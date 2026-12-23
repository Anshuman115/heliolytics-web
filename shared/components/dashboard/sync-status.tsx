'use client';

import { useDashboard, useSyncFacts, type LoadState, type SyncFacts } from '@shared/lib/dashboard/context';
import { istStamp } from '@shared/lib/dates';
import { formatDayShort, formatIst } from '@shared/lib/format';
import { cn } from '@shared/lib/utils';
import { Loadable } from './loadable';

type Form = {
  /** A short line for narrow screens. */
  compact?: boolean;
  /** Ends the compact line below `md`. */
  note?: string;
};

/** The sync status of the dashboard around it. */
export function SyncStatus(form: Form) {
  const { load } = useDashboard();
  const facts = useSyncFacts();
  return <SyncLine load={load.sync} {...facts} {...form} />;
}

/** The sync status line: last ingest, data through and stream count. */
export function SyncLine({ load, syncing, lastIngest, dataThrough, streams, compact, note }: SyncFacts & Form & { load: LoadState }) {
  const known = lastIngest !== null;
  const dot = <span aria-hidden className={cn('size-2 shrink-0 rounded-pill', syncing || known ? 'bg-ac' : 'bg-mut')} />;

  return (
    <Loadable state={load} className="min-h-6 flex-row px-3 py-1">
      {compact ? (
        <p className="flex items-center gap-2 text-sm text-mut">
          {dot}
          <span>
            {syncing ? (
              'Syncing'
            ) : dataThrough !== null ? (
              `Data through ${formatDayShort(dataThrough)}`
            ) : known ? (
              'Data available'
            ) : (
              'Last ingest unknown'
            )}
            {!syncing && known && <span className="hidden md:inline">, last ingest {formatIst(istStamp(lastIngest))} IST</span>}
            {note && <span className="md:hidden"> · {note}</span>}
          </span>
        </p>
      ) : (
        <p className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mut" aria-label="Sync status">
          <span className={cn('flex items-center gap-2 font-medium', syncing || known ? 'text-ink' : 'text-mut')}>
            {dot}
            {syncing ? 'Syncing' : known ? 'Data available' : 'Last ingest unknown'}
          </span>
          {known && <span>Last ingest {formatIst(istStamp(lastIngest))} IST</span>}
          {dataThrough !== null && <span>Data through {formatDayShort(dataThrough)}</span>}
          {streams !== null && <span>{streams} data streams</span>}
        </p>
      )}
    </Loadable>
  );
}
