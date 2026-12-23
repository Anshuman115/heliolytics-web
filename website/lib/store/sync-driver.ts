import { SYNC_KINDS, type SyncEvent, type SyncPhase, type SyncState } from '../demo/sync';
import { demoActions } from './store';

/**
 * The clock the pure reducer runs on. It is module-level, so a sync keeps
 * running when the phone is on another screen or scrolled out of view.
 *
 * The whole run lasts about eight seconds to `complete`: two connect stages,
 * sixteen kind slices and the upload. The completion state then holds while
 * the toast is up, so the next run starts from idle.
 */
const CONNECT_MS = 700;
const AUTH_MS = 700;
/** Minutes the remaining percentage would take at the demo speed; the ETA copy only. */
const TOTAL_MINUTES = 6;
const KIND_MS = 380;
const UPLOAD_MS = 600;
const HOLD_MS = 2600;

let timers: ReturnType<typeof setTimeout>[] = [];
/** A run is scheduled or on screen until it settles. Makes a second start a no-op. */
let running = false;
/** Mirrors the reducer's `syncedOnce`, so a repeat run schedules no kind work. */
let repeated = false;

/** True while the strap is busy: connecting, checking the key, pulling or uploading. */
export function isSyncRunningPhase(phase: SyncPhase): boolean {
  return (
    phase === 'connecting' ||
    phase === 'authenticating' ||
    phase === 'fetching' ||
    phase === 'uploading'
  );
}

export function isSyncRunning(sync: SyncState): boolean {
  return isSyncRunningPhase(sync.phase);
}

/** True while the run still owns the screen, including the completion toast. */
export function isSyncBusy(sync: SyncState): boolean {
  return isSyncRunning(sync) || sync.phase === 'complete';
}

/** Minutes left at the demo speed, or null before the percentage is worth quoting. */
export function etaMinutes(progress: number): number | null {
  if (progress < 5 || progress >= 100) return null;
  return Math.max(1, Math.ceil(((100 - progress) / 100) * TOTAL_MINUTES));
}

function emit(event: SyncEvent): void {
  demoActions.dispatchSync(event);
}

function schedule(delay: number, run: () => void): void {
  timers.push(setTimeout(run, delay));
}

function clearTimers(): void {
  for (const timer of timers) clearTimeout(timer);
  timers = [];
}

function settle(): void {
  emit({ type: 'settle' });
  clearTimers();
  running = false;
}

/**
 * Start the simulated sync. A press while a run is scheduled or on screen does
 * nothing, as in the app; the reducer would ignore the event too.
 */
export function startSync(): void {
  if (running) return;
  running = true;

  const second = repeated;
  emit({ type: 'start' });
  schedule(CONNECT_MS, () => emit({ type: 'connected' }));
  schedule(CONNECT_MS + AUTH_MS, () => {
    emit({ type: 'authenticated' });
    if (second) return schedule(HOLD_MS, settle);
    for (let index = 0; index < SYNC_KINDS.length; index += 1) {
      const base = index * KIND_MS;
      schedule(base + KIND_MS * 0.35, () => emit({ type: 'kindProgress', fraction: 0.35 }));
      schedule(base + KIND_MS * 0.75, () => emit({ type: 'kindProgress', fraction: 0.75 }));
      schedule(base + KIND_MS, () => emit({ type: 'kindDone' }));
    }
    const uploaded = SYNC_KINDS.length * KIND_MS;
    schedule(uploaded + UPLOAD_MS * 0.5, () => emit({ type: 'uploadProgress', fraction: 0.5 }));
    schedule(uploaded + UPLOAD_MS, () => {
      emit({ type: 'uploadDone' });
      repeated = true;
    });
    schedule(uploaded + UPLOAD_MS + HOLD_MS, settle);
  });
}
