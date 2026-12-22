'use client';

import { useDashboard, useSyncFacts } from '@shared/lib/dashboard/context';
import { istStamp } from '@shared/lib/dates';
import { formatDayShort, formatIst } from '@shared/lib/format';
import { cn } from '@shared/lib/utils';
import { Loadable } from './loadable';

/** The sync status line: last ingest, data through and stream count. */
export function SyncStatus() {
  const { load } = useDashboard();
  const { syncing, lastIngest, dataThrough, streams } = useSyncFacts();
  const known = lastIngest !== null;

  return (
    <Loadable state={load.sync} className="min-h-6 flex-row px-3 py-1">
      <p className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mut" aria-label="Sync status">
        <span className="flex items-center gap-2 font-medium text-ink">
          <span aria-hidden className={cn('size-2 rounded-pill', syncing || known ? 'bg-ac' : 'bg-mut')} />
          {syncing ? 'Syncing' : known ? 'Data available' : 'Last ingest unknown'}
        </span>
        {known && <span>Last ingest {formatIst(istStamp(lastIngest))} IST</span>}
        {dataThrough !== null && <span>Data through {formatDayShort(dataThrough)}</span>}
        {streams !== null && <span>{streams} data streams</span>}
      </p>
    </Loadable>
  );
}
