import { describe, expect, it } from 'vitest';
import {
  initialSyncState,
  SYNC_KINDS,
  syncReducer,
} from './index';
import type { SyncEvent, SyncState } from './index';

const EXPECTED_LABELS = [
  'Activity',
  'Heart rate',
  'Sleep',
  'HRV',
  'Resting HR',
  'Peak HR',
  'HR recovery',
  'Blood oxygen',
  'Breathing in sleep',
  'Breathing rate',
  'Stress',
  'Heart points',
  'Skin temperature',
  'Workouts',
  'Strap stats',
  'Other data',
];

function send(state: SyncState, ...events: SyncEvent[]): SyncState {
  return events.reduce(syncReducer, state);
}

function completedRun(): SyncState {
  let state = send(initialSyncState, { type: 'start' }, { type: 'connected' }, {
    type: 'authenticated',
  });
  for (let index = 0; index < SYNC_KINDS.length; index += 1) {
    state = syncReducer(state, { type: 'kindProgress', fraction: 1 });
    state = syncReducer(state, { type: 'kindDone' });
  }
  return send(state, { type: 'uploadProgress', fraction: 1 }, { type: 'uploadDone' });
}

describe('sync kinds', () => {
  it('lists the sixteen kinds in the spec order with fixed positive rows', () => {
    expect(SYNC_KINDS).toHaveLength(16);
    expect(SYNC_KINDS.map((kind) => kind.label)).toEqual(EXPECTED_LABELS);
    expect(new Set(SYNC_KINDS.map((kind) => kind.id)).size).toBe(16);
    for (const kind of SYNC_KINDS) expect(kind.rows).toBeGreaterThan(0);
  });
});

describe('initial state', () => {
  it('is idle on the pre-sync dataset with no kind pulled', () => {
    expect(initialSyncState.phase).toBe('idle');
    expect(initialSyncState.dataset).toBe('pre');
    expect(initialSyncState.kindIndex).toBe(0);
    expect(initialSyncState.progress).toBe(0);
    expect(initialSyncState.syncedOnce).toBe(false);
    expect(initialSyncState.kinds).toHaveLength(16);
    expect(
      initialSyncState.kinds.every((kind) => kind.status === 'waiting' && kind.rows === null),
    ).toBe(true);
  });
});

describe('stage order and progress', () => {
  it('runs idle, connecting, authenticating, sixteen kinds, uploading, complete', () => {
    const seen: SyncState['phase'][] = [initialSyncState.phase];

    let state = syncReducer(initialSyncState, { type: 'start' });
    seen.push(state.phase);
    expect(state.progress).toBe(0);

    state = syncReducer(state, { type: 'connected' });
    seen.push(state.phase);
    expect(state.progress).toBe(0);

    state = syncReducer(state, { type: 'authenticated' });
    seen.push(state.phase);
    expect(state.phase).toBe('fetching');
    expect(state.kindIndex).toBe(0);
    expect(state.kinds[0]?.status).toBe('pulling');

    const progress: number[] = [state.progress];
    for (let index = 0; index < SYNC_KINDS.length; index += 1) {
      expect(state.kindIndex).toBe(index);
      expect(state.kinds[index]?.status).toBe('pulling');

      for (const fraction of [0.25, 0.5, 1, 5]) {
        state = syncReducer(state, { type: 'kindProgress', fraction });
        progress.push(state.progress);
        expect(state.progress).toBeLessThanOrEqual((index + 1) * 5);
      }
      expect(state.progress).toBe((index + 1) * 5);

      state = syncReducer(state, { type: 'kindDone' });
      expect(state.kinds[index]?.status).toBe('done');
      expect(state.kinds[index]?.rows).toBe(SYNC_KINDS[index]?.rows);
      progress.push(state.progress);
    }

    expect(state.phase).toBe('uploading');
    expect(state.kindIndex).toBe(16);
    expect(state.progress).toBe(80);

    state = syncReducer(state, { type: 'uploadProgress', fraction: 0.5 });
    progress.push(state.progress);
    expect(state.progress).toBe(90);

    state = syncReducer(state, { type: 'uploadProgress', fraction: 0.2 });
    progress.push(state.progress);
    expect(state.progress).toBe(90);

    state = syncReducer(state, { type: 'uploadProgress', fraction: 2 });
    progress.push(state.progress);
    expect(state.progress).toBe(100);

    state = syncReducer(state, { type: 'uploadDone' });
    seen.push(state.phase);
    progress.push(state.progress);

    expect(seen).toEqual([
      'idle',
      'connecting',
      'authenticating',
      'fetching',
      'complete',
    ]);
    expect(state.phase).toBe('complete');
    expect(state.dataset).toBe('post');
    expect(state.syncedOnce).toBe(true);
    expect(state.progress).toBe(100);

    for (let index = 1; index < progress.length; index += 1) {
      expect(progress[index]).toBeGreaterThanOrEqual(progress[index - 1] ?? 0);
    }
  });

  it('clamps kind progress rather than moving backwards', () => {
    const fetching = send(
      initialSyncState,
      { type: 'start' },
      { type: 'connected' },
      { type: 'authenticated' },
      { type: 'kindProgress', fraction: 0.6 },
      { type: 'kindDone' },
    );
    const before = fetching.progress;
    const stalled = syncReducer(fetching, { type: 'kindProgress', fraction: -3 });
    expect(stalled.progress).toBe(before);
    const capped = syncReducer(fetching, { type: 'kindProgress', fraction: 9 });
    expect(capped.progress).toBe(10);
  });
});

describe('second run', () => {
  it('ends in nothing new right after authenticating', () => {
    let state = syncReducer(completedRun(), { type: 'settle' });
    expect(state.phase).toBe('idle');
    expect(state.dataset).toBe('post');
    expect(state.progress).toBe(0);
    expect(state.syncedOnce).toBe(true);

    state = send(state, { type: 'start' }, { type: 'connected' }, { type: 'authenticated' });
    expect(state.phase).toBe('nothingNew');
    expect(state.dataset).toBe('post');
    expect(state.progress).toBe(0);
    expect(state.kinds.every((kind) => kind.status === 'waiting')).toBe(true);

    state = syncReducer(state, { type: 'settle' });
    expect(state.phase).toBe('idle');
    expect(state.dataset).toBe('post');
  });
});

describe('invalid events', () => {
  it('returns the same state object in the wrong phase', () => {
    const connecting = syncReducer(initialSyncState, { type: 'start' });
    const authenticating = syncReducer(connecting, { type: 'connected' });
    const fetching = syncReducer(authenticating, { type: 'authenticated' });
    const uploading = send(
      fetching,
      ...Array.from({ length: SYNC_KINDS.length }, (): SyncEvent => ({ type: 'kindDone' })),
    );
    const complete = send(uploading, { type: 'uploadDone' });
    const secondRun = syncReducer(syncReducer(complete, { type: 'settle' }), {
      type: 'start',
    });
    const nothingNew = send(secondRun, { type: 'connected' }, { type: 'authenticated' });

    const cases: Array<[SyncState, SyncEvent]> = [
      [initialSyncState, { type: 'connected' }],
      [initialSyncState, { type: 'authenticated' }],
      [initialSyncState, { type: 'kindProgress', fraction: 0.5 }],
      [initialSyncState, { type: 'kindDone' }],
      [initialSyncState, { type: 'uploadProgress', fraction: 0.5 }],
      [initialSyncState, { type: 'uploadDone' }],
      [initialSyncState, { type: 'settle' }],
      [connecting, { type: 'start' }],
      [connecting, { type: 'authenticated' }],
      [authenticating, { type: 'start' }],
      [authenticating, { type: 'kindDone' }],
      [fetching, { type: 'start' }],
      [fetching, { type: 'authenticated' }],
      [fetching, { type: 'uploadProgress', fraction: 0.5 }],
      [fetching, { type: 'uploadDone' }],
      [fetching, { type: 'settle' }],
      [uploading, { type: 'start' }],
      [uploading, { type: 'kindProgress', fraction: 0.5 }],
      [uploading, { type: 'kindDone' }],
      [uploading, { type: 'settle' }],
      [complete, { type: 'start' }],
      [complete, { type: 'kindDone' }],
      [complete, { type: 'uploadDone' }],
      [nothingNew, { type: 'kindDone' }],
      [nothingNew, { type: 'uploadDone' }],
    ];

    for (const [state, event] of cases) {
      const before = structuredClone(state);
      expect(syncReducer(state, event)).toBe(state);
      expect(state).toEqual(before);
    }
  });

  it('ignores non-finite progress fractions', () => {
    const fetching = send(
      initialSyncState,
      { type: 'start' },
      { type: 'connected' },
      { type: 'authenticated' },
    );
    const nan = syncReducer(fetching, { type: 'kindProgress', fraction: Number.NaN });
    expect(nan.progress).toBe(fetching.progress);
    const infinite = syncReducer(fetching, {
      type: 'kindProgress',
      fraction: Number.POSITIVE_INFINITY,
    });
    expect(infinite.progress).toBe(5);
  });
});
