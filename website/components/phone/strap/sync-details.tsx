'use client';

import { ChevronLeft } from 'lucide-react';
import { Dot } from '@shared/components/dots/dot';
import { SlidingNumber } from '@shared/components/motion/sliding-number';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { SYNC_KINDS } from '@shared/lib/demo';
import { useDemoDataset, useDemoState } from '@shared/lib/store';
import { count } from '@shared/lib/format';
import { kindsDone, kindsPosition, syncedLine } from './copy';

/**
 * Sync details: the `n/16` hero and one row per kind, in the app's order.
 * Rows move waiting to pulling to done; a done row keeps its fixed row count.
 */
export function SyncDetailsScreen({ onBack }: { onBack: (() => void) | null }) {
  const sync = useDemoState((state) => state.sync);
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();
  const done = kindsDone(sync);
  const position = kindsPosition(sync);
  const pullingIndex = sync.phase === 'fetching' ? position - 1 : -1;
  const chip =
    sync.phase === 'fetching'
      ? (SYNC_KINDS[pullingIndex]?.label.toLowerCase() ?? 'syncing')
      : sync.phase === 'uploading'
        ? 'uploading'
        : null;

  return (
    <div className="flex h-full flex-col gap-3 bg-bg px-4 pt-13 pb-4">
      <header className="flex h-[42px] items-center gap-2.5 px-0.5">
        {onBack ? (
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="flex size-7 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        ) : null}
        <p className="truncate text-title font-bold text-ink">Sync details</p>
      </header>

      <div className="flex items-end gap-2.5">
        <p
          role="group"
          className="text-num-60 leading-none font-bold tracking-num text-ink"
          aria-label={`${done} of 16 kinds synced${chip ? `, ${chip}` : ''}`}
        >
          {reduced ? (
            <span aria-hidden>
              {done}/16
            </span>
          ) : (
            <span aria-hidden className="flex items-end">
              <SlidingNumber value={done} />
              /16
            </span>
          )}
        </p>
        {chip !== null && (
          <span className="mb-1 inline-flex items-center rounded-pill bg-well px-3 py-1.5 text-sm font-bold text-ink">
            {chip}
          </span>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-card bg-card px-4.5 py-3">
        <ul aria-label="The sixteen sync kinds" className="flex flex-col gap-2.5">
          {SYNC_KINDS.map((kind, index) => {
            const state = sync.kinds[index];
            const status = state?.status ?? 'waiting';
            const pulling = status === 'pulling';
            const waiting = status === 'waiting';
            return (
              <li key={kind.id} className="flex h-7 items-center gap-2.5">
                <span className="flex size-3.5 shrink-0 items-center justify-center">
                  {status === 'done' ? (
                    <Dot kind="good" size={14} />
                  ) : pulling ? (
                    <Dot kind="pending" size={14} />
                  ) : (
                    <Dot kind="empty" size={14} />
                  )}
                </span>
                <span
                  className={`min-w-0 flex-1 truncate text-label leading-[17px] ${
                    pulling ? 'font-bold' : waiting ? 'font-medium text-dim' : 'font-medium text-ink'
                  }`}
                >
                  {kind.label}
                </span>
                <span className="shrink-0 text-sm leading-[15px]">
                  {status === 'done' ? (
                    <span className="text-mut">{count(state?.rows ?? kind.rows)}</span>
                  ) : pulling ? (
                    <span className="font-bold text-ink">Pulling</span>
                  ) : (
                    <span className="text-dim">—</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="text-caption text-mut">{syncedLine(dataset)}</p>
    </div>
  );
}
