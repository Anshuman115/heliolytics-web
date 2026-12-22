'use client';

import { useDemoDataset, useDemoState } from '@shared/lib/store';
import { formatDayShort, formatIst } from '@shared/lib/format';

/** The sync status line: last ingest, data through and stream count for the current dataset. */
export function SyncStatus() {
  const dataset = useDemoDataset();
  const phase = useDemoState((state) => state.sync.phase);
  const { coverage } = dataset;
  const syncing = phase !== 'idle' && phase !== 'complete' && phase !== 'nothingNew';

  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mut" aria-label="Sync status">
      <span className="flex items-center gap-2 font-medium text-ink">
        <span aria-hidden className="size-2 rounded-pill bg-ac" />
        {syncing ? 'Syncing' : 'Data available'}
      </span>
      <span>Last ingest {formatIst(coverage.lastIngest)} IST</span>
      <span>Data through {formatDayShort(coverage.dataThrough)}</span>
      <span>{coverage.streams} data streams</span>
    </p>
  );
}
