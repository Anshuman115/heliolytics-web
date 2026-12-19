'use client';

import { BatteryMedium, ChevronRight, RefreshCw, Upload } from 'lucide-react';
import { batteryView } from '@/lib/views';
import { SYNC_KINDS, type DemoDataset } from '@/lib/demo';
import { useDemoState } from '@/lib/store';
import { isSyncRunning, startSync } from '@/lib/store/sync-driver';
import { kindsPosition, syncDots, syncedLine } from '../strap/copy';

export type StrapStripProps = {
  dataset: DemoDataset;
  day: string;
  onOpenStrap: () => void;
};

/** The run, as Today shows it while it lasts: the tile, the line and ten dots. */
function SyncRunStrip({ label, filled }: { label: string; filled: number }) {
  return (
    <div className="flex h-[58px] items-center justify-center gap-2">
      <div className="flex flex-col items-center gap-2">
        <p className="flex items-center gap-2 text-body font-bold text-ink">
          <span className="flex size-7 items-center justify-center rounded-pill bg-ac">
            <RefreshCw aria-hidden className="size-[15px] text-onac" />
          </span>
          {label}
        </p>
        <div aria-hidden className="flex items-center gap-1.5">
          {Array.from({ length: 10 }, (_, index) => (
            <span
              key={index}
              className={`size-2.25 rounded-pill ${index < filled ? 'bg-ink' : 'bg-dl'}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Today's strap strip. A run shows the app's syncing line and ten dots; at rest
 * it shows the battery, the link and the Sync control.
 */
export function StrapStrip({ dataset, day, onOpenStrap }: StrapStripProps) {
  const sync = useDemoState((state) => state.sync);
  const battery = batteryView(dataset, day);
  const value = battery.status === 'ok' ? battery.value : null;
  const running = isSyncRunning(sync);

  if (running) {
    const kind = SYNC_KINDS[sync.kindIndex];
    const pct = Math.round(sync.progress);
    const label =
      sync.phase === 'fetching' && kind
        ? `Reading ${kind.label.toLowerCase()} · ${kindsPosition(sync)} of 16`
        : `Syncing strap · ${pct}%`;
    return <SyncRunStrip label={label} filled={syncDots(sync)} />;
  }

  return (
    <div className="flex items-center gap-2.5 rounded-card bg-card px-3.5 py-2.5">
      <button
        type="button"
        onClick={onOpenStrap}
        aria-label={
          value ? `Strap: ${value.level}% battery, ${value.connected ? 'connected' : 'not connected'}` : 'Strap: battery unavailable'
        }
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-tile text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-tile bg-well">
          <BatteryMedium aria-hidden className="size-4 text-acx" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-label font-semibold text-ink">Strap</span>
          <span className="truncate text-caption text-mut">
            {value
              ? `${value.level}%${value.charging ? ' · charging' : ''} · ${value.connected ? 'Connected' : 'Not connected'} · ${syncedLine(dataset)}`
              : 'Battery unavailable'}
          </span>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-mut" />
      </button>
      <button
        type="button"
        onClick={startSync}
        className="flex shrink-0 items-center gap-1 rounded-pill bg-well px-3 py-1.5 text-sm font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
      >
        <Upload aria-hidden className="size-3.5" />
        Sync
      </button>
    </div>
  );
}
