'use client';

import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { Progress } from '@shared/components/ui/progress';
import { batteryView } from '@/lib/views';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { demoActions, useDemoDataset, useDemoState } from '@shared/lib/store';
import { etaMinutes, isSyncBusy, isSyncRunning, startSync } from '@shared/lib/store/sync-driver';
import { PhoneNumber } from '../phone-number';
import {
  STRAP_LABEL,
  handNote,
  kindsPosition,
  primaryLabel,
  statusWord,
  syncDots,
  syncedLine,
} from './copy';

/** 79 x 36 battery outline with the filled part in the accent, as on the app's dark card. */
function BatteryGlyph({ level }: { level: number | null }) {
  const filled = level === null ? 0 : Math.round((64 * Math.min(100, Math.max(0, level))) / 100);
  return (
    <svg aria-hidden focusable="false" width={79} height={36} viewBox="0 0 79 36" className="shrink-0">
      <rect x={1} y={1} width={70} height={34} rx={8} fill="none" stroke="var(--bg)" strokeWidth={2} />
      <rect x={74} y={14} width={5} height={8} rx={2} fill="var(--bg)" />
      {filled > 0 && <rect x={4} y={4} width={filled} height={28} rx={2} fill="var(--ac)" />}
    </svg>
  );
}

/** The ten sync dots: filled as kinds complete, the pulling one ringed in the card fill. */
function KindDots({ filled, pulling }: { filled: number; pulling: boolean }) {
  return (
    <div aria-hidden className="flex h-3 items-center justify-between gap-1">
      {Array.from({ length: 10 }, (_, index) => {
        const isFilled = index < filled;
        const isPulling = pulling && index === filled;
        return (
          <span
            key={index}
            className="size-3 rounded-pill"
            style={{
              background: isFilled ? 'var(--ac)' : undefined,
              border: isFilled
                ? undefined
                : `${isPulling ? 2 : 1.5}px solid ${isPulling ? 'var(--bg)' : 'var(--mut)'}`,
            }}
          />
        );
      })}
    </div>
  );
}

/** The strap's entries: the pages the app opens from the strap card. */
const STRAP_ENTRIES: readonly (readonly [string, string])[] = [
  ['Battery', 'strap-battery'],
  ['Wear', 'strap-wear'],
  ['Upload queue', 'upload-queue'],
  ['Manage', 'manage-strap'],
  ['Phone alerts', 'band-alerts'],
  ['Actions', 'strap-actions'],
];

/** Strap: the link and battery, the sync action and its run. */
export function StrapScreen({ onBack }: { onBack: (() => void) | null }) {
  const sync = useDemoState((state) => state.sync);
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();
  const battery = batteryView(dataset, dataset.anchor);
  const level = battery.status === 'ok' ? battery.value.level : null;

  const running = isSyncRunning(sync);
  const busy = isSyncBusy(sync);
  const complete = sync.phase === 'complete';
  const compact = running || complete;
  const pct = Math.round(sync.progress);
  const eta = etaMinutes(pct);
  const position = kindsPosition(sync);
  const filled = syncDots(sync);
  const pulling = sync.phase === 'fetching';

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
        <p className="truncate text-title font-bold text-ink">Strap</p>
      </header>

      <div className="flex flex-col gap-3">
        <div
          data-region="battery"
          className={`flex flex-col gap-3 rounded-card bg-ink ${compact ? 'px-[18px] py-4' : 'px-[22px] py-5'}`}
        >
          <div className="flex items-center justify-between gap-2 text-tiny font-bold tracking-caps text-mut uppercase">
            <span className="truncate">{STRAP_LABEL}</span>
            <span>Battery</span>
          </div>

          <div className={`flex items-end gap-2 ${level === null ? 'h-9' : compact ? 'h-[76px]' : 'h-[86px]'}`}>
            {level === null ? (
              <span className="text-num-36 leading-none font-bold tracking-num text-bg">Unknown</span>
            ) : (
              <PhoneNumber
                value={String(level)}
                fontSize={compact ? 76 : 86}
                label={`Strap battery ${level} percent`}
                className={`leading-none font-bold tracking-num text-bg ${compact ? 'text-num-76' : 'text-display'}`}
              />
            )}
            {level !== null && (
              <span className="pb-px pl-0.5 text-h3 leading-[28px] font-bold text-mut">%</span>
            )}
            <span className="flex-1" />
            <BatteryGlyph level={level} />
          </div>

          <div data-region="link" className="flex h-[18px] items-center gap-1.5">
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-pill"
              style={
                sync.phase === 'connecting'
                  ? { border: '1.5px solid var(--ac)' }
                  : { background: 'var(--ac)' }
              }
            />
            <p
              role="status"
              data-sync-status=""
              className="min-w-0 flex-1 truncate text-body leading-[18px] font-bold text-bg"
            >
              {statusWord(sync)}
            </p>
            <span className="shrink-0 text-caption leading-[14px] text-mut">{syncedLine(dataset)}</span>
          </div>

          {(running || complete) && (
            <div className="flex flex-col gap-3">
              <KindDots filled={filled} pulling={pulling} />
              <div className="flex h-3.5 items-center justify-between text-caption">
                <span className="text-caption text-mut">
                  {position} of 16
                </span>
                <button
                  type="button"
                  onClick={() => demoActions.phonePush({ id: 'sync-details' })}
                  className="flex items-center gap-0.5 rounded-xs text-caption font-bold text-bg outline-none focus-visible:ring-2 focus-visible:ring-ac"
                >
                  Details
                  <ChevronRight aria-hidden className="size-3" />
                </button>
              </div>
            </div>
          )}

          {(running || complete) && (
            <div className="flex flex-col gap-2.5">
              <Progress
                value={pct}
                max={100}
                aria-valuenow={pct}
                aria-label="Sync progress"
                className={`h-2 rounded-xs bg-well ${reduced ? '[&_[data-slot=progress-indicator]]:transition-none' : ''}`}
              />
              <div className="flex h-[13px] items-center justify-between text-xs text-mut">
                <span>{pct}% pulled</span>
                {eta !== null && <span>≈ {eta} min</span>}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => demoActions.phonePush({ id: 'sync-details' })}
              className="inline-flex items-center rounded-pill bg-well px-3 py-1.5 text-sm font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
            >
              Sync details
            </button>
            {complete && (
              <span className="text-caption text-mut">16 of 16 kinds</span>
            )}
          </div>
        </div>

        <button
          type="button"
          data-region="sync"
          onClick={startSync}
          className={`flex h-14 items-center justify-center gap-2 rounded-button text-title font-bold outline-none focus-visible:ring-2 focus-visible:ring-ac ${
            busy ? 'bg-well text-mut' : 'bg-ac text-onac'
          }`}
        >
          <RefreshCw aria-hidden className={`size-[18px] ${running && !reduced ? 'animate-spin' : ''}`} />
          {primaryLabel(sync)}
        </button>

        <p className="px-1 text-caption text-mut">
          A sync pulls the sixteen kinds from the strap, then uploads them.
        </p>

        <div role="group" aria-label="Strap entries" className="flex flex-wrap gap-1.5">
          {STRAP_ENTRIES.map(([label, id]) => (
            <button
              key={id}
              type="button"
              data-phone-entry=""
              onClick={() => demoActions.phonePush({ id })}
              className="rounded-pill bg-card px-3 py-1.5 text-sm font-bold text-ink outline-none transition-colors hover:text-acx focus-visible:ring-2 focus-visible:ring-ac"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-auto text-center font-hand text-h2 leading-[33px] font-semibold text-acx">
        {handNote(sync, dataset)}
      </p>
    </div>
  );
}
