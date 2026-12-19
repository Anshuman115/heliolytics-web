'use client';

import { BatteryMedium, ChevronRight } from 'lucide-react';
import { batteryView } from '@/lib/views';
import type { DemoDataset } from '@/lib/demo';

export type StrapStripProps = {
  dataset: DemoDataset;
  day: string;
  onOpenStrap: () => void;
};

/**
 * Today's strap strip. It reads the day's battery view only; the simulated
 * sync that drives it belongs to the sync package.
 */
export function StrapStrip({ dataset, day, onOpenStrap }: StrapStripProps) {
  const battery = batteryView(dataset, day);
  const value = battery.status === 'ok' ? battery.value : null;

  return (
    <button
      type="button"
      onClick={onOpenStrap}
      aria-label={
        value ? `Strap: ${value.level}% battery, ${value.connected ? 'connected' : 'not connected'}` : 'Strap: battery unavailable'
      }
      className="flex items-center gap-2.5 rounded-card bg-card px-3.5 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
    >
      <span className="flex size-8 items-center justify-center rounded-tile bg-well">
        <BatteryMedium aria-hidden className="size-4 text-acx" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-label font-semibold text-ink">Strap</span>
        <span className="text-caption text-mut">
          {value ? `${value.level}%${value.charging ? ' · charging' : ''} · ${value.connected ? 'Connected' : 'Not connected'}` : 'Battery unavailable'}
        </span>
      </span>
      <ChevronRight aria-hidden className="size-4 text-mut" />
    </button>
  );
}
