import { type DemoDataset } from '@shared/lib/demo';
import { SYNC_KINDS, type SyncState } from '@/lib/demo/sync';
import { isSyncRunning } from '@/lib/store/sync-driver';

/** The demo strap's name and MAC suffix, as the app writes it on the battery card. */
export const STRAP_LABEL = 'HELIO ..A3F2';

/** The anchor morning's 07:30 IST; the relative sync age is measured from it, never from a clock. */
function anchorMorning(anchor: string): number {
  return Date.parse(`${anchor}T07:30:00+05:30`);
}

/** `Synced 9h ago` before the sync, `Synced just now` after it. Reads coverage, not the clock. */
export function syncedLine(dataset: DemoDataset): string {
  const minutes = Math.max(
    0,
    Math.round((anchorMorning(dataset.anchor) - Date.parse(dataset.coverage.lastIngest)) / 60_000),
  );
  if (minutes < 1) return 'Synced just now';
  if (minutes < 60) return `Synced ${minutes}m ago`;
  if (minutes < 24 * 60) return `Synced ${Math.floor(minutes / 60)}h ago`;
  return `Synced ${Math.floor(minutes / (24 * 60))}d ago`;
}

/** The hero's status word for the run. */
export function statusWord(sync: SyncState): string {
  switch (sync.phase) {
    case 'connecting':
      return 'Connecting';
    case 'authenticating':
      return 'Checking your key';
    case 'fetching': {
      const kind = SYNC_KINDS[sync.kindIndex];
      return kind ? `Syncing ${kind.label.toLowerCase()}` : 'Syncing';
    }
    case 'uploading':
      return 'Uploading';
    case 'complete':
      return 'Synced just now';
    case 'nothingNew':
      return 'Nothing new to sync';
    case 'idle':
      return 'Connected';
  }
}

/** The staple hand note under the page, as in the app. */
export function handNote(sync: SyncState, dataset: DemoDataset): string {
  switch (sync.phase) {
    case 'connecting':
      return 'finding strap';
    case 'authenticating':
      return 'checking key';
    case 'fetching': {
      const kind = SYNC_KINDS[sync.kindIndex];
      return kind ? `pulling ${kind.label.toLowerCase()}` : `pulling ${Math.round(sync.progress)}%`;
    }
    case 'uploading':
      return 'safe on phone';
    case 'complete':
      return 'all uploaded';
    case 'nothingNew':
      return 'nothing new';
    case 'idle':
      return dataset.anchor === dataset.coverage.dataThrough ? 'all uploaded' : 'in range';
  }
}

/** A sync is scheduled or on screen; the primary control says so and ignores presses. */
export function primaryLabel(sync: SyncState): string {
  return isSyncRunning(sync) || sync.phase === 'complete' ? 'Syncing' : 'Sync now';
}

/** Kinds already done, the count the hero and Sync details show. */
export function kindsDone(sync: SyncState): number {
  return sync.kinds.filter((kind) => kind.status === 'done').length;
}

/** Position in the sixteen-kind list, counting the one being pulled. */
export function kindsPosition(sync: SyncState): number {
  const done = kindsDone(sync);
  return sync.phase === 'fetching' ? Math.min(SYNC_KINDS.length, done + 1) : done;
}

/** Leading dots filled out of ten, from the position in the list. */
export function syncDots(sync: SyncState): number {
  return Math.floor((kindsPosition(sync) * 10) / SYNC_KINDS.length);
}

