export type SyncKindId =
  | 'activity'
  | 'heart-rate'
  | 'sleep'
  | 'hrv'
  | 'resting-hr'
  | 'peak-hr'
  | 'hr-recovery'
  | 'blood-oxygen'
  | 'breathing-in-sleep'
  | 'breathing-rate'
  | 'stress'
  | 'heart-points'
  | 'skin-temperature'
  | 'workouts'
  | 'strap-stats'
  | 'other-data';

export type SyncKind = {
  id: SyncKindId;
  label: string;
  /** Fixed row count shown when this kind completes. */
  rows: number;
};

/** The sixteen kinds, in the order the strap pulls them. */
export const SYNC_KINDS: readonly SyncKind[] = [
  { id: 'activity', label: 'Activity', rows: 24 },
  { id: 'heart-rate', label: 'Heart rate', rows: 288 },
  { id: 'sleep', label: 'Sleep', rows: 1 },
  { id: 'hrv', label: 'HRV', rows: 1 },
  { id: 'resting-hr', label: 'Resting HR', rows: 1 },
  { id: 'peak-hr', label: 'Peak HR', rows: 1 },
  { id: 'hr-recovery', label: 'HR recovery', rows: 1 },
  { id: 'blood-oxygen', label: 'Blood oxygen', rows: 9 },
  { id: 'breathing-in-sleep', label: 'Breathing in sleep', rows: 1 },
  { id: 'breathing-rate', label: 'Breathing rate', rows: 1 },
  { id: 'stress', label: 'Stress', rows: 96 },
  { id: 'heart-points', label: 'Heart points', rows: 1 },
  { id: 'skin-temperature', label: 'Skin temperature', rows: 1 },
  { id: 'workouts', label: 'Workouts', rows: 2 },
  { id: 'strap-stats', label: 'Strap stats', rows: 1 },
  { id: 'other-data', label: 'Other data', rows: 6 },
];

export type SyncPhase =
  | 'idle'
  | 'connecting'
  | 'authenticating'
  | 'fetching'
  | 'uploading'
  | 'complete'
  | 'nothingNew';

export type SyncKindStatus = 'waiting' | 'pulling' | 'done';

export type SyncKindState = {
  id: SyncKindId;
  status: SyncKindStatus;
  /** Fixed row count once the kind is done, else null. */
  rows: number | null;
};

export type SyncState = {
  phase: SyncPhase;
  /** Which dataset the shared store should show. */
  dataset: 'pre' | 'post';
  /**
   * Index of the kind being pulled. It is 16 once fetching finishes, and 0
   * while idle or before the first kind starts.
   */
  kindIndex: number;
  /** 0-100. Fetching owns 0-80, in sixteen equal slices; uploading owns 80-100. */
  progress: number;
  kinds: SyncKindState[];
  /** True after one completed sync; the next run then finds nothing new. */
  syncedOnce: boolean;
};

export type SyncEvent =
  | { type: 'start' }
  | { type: 'connected' }
  | { type: 'authenticated' }
  | { type: 'kindProgress'; fraction: number }
  | { type: 'kindDone' }
  | { type: 'uploadProgress'; fraction: number }
  | { type: 'uploadDone' }
  | { type: 'settle' };

const KIND_SLICE = 80 / SYNC_KINDS.length;

function waitingKinds(): SyncKindState[] {
  return SYNC_KINDS.map((kind) => ({ id: kind.id, status: 'waiting', rows: null }));
}

function pullingKinds(kinds: SyncKindState[], index: number): SyncKindState[] {
  return kinds.map((kind, position) =>
    position === index ? { ...kind, status: 'pulling' } : kind,
  );
}

function clampFraction(fraction: number): number {
  if (Number.isNaN(fraction)) return 0;
  return Math.min(1, Math.max(0, fraction));
}

export const initialSyncState: SyncState = {
  phase: 'idle',
  dataset: 'pre',
  kindIndex: 0,
  progress: 0,
  kinds: waitingKinds(),
  syncedOnce: false,
};

/**
 * Pure sync reducer. The timer lives outside: this only advances on events,
 * never reads the clock, and returns the same state object for an event that
 * does not apply to the current phase.
 */
export function syncReducer(state: SyncState, event: SyncEvent): SyncState {
  switch (event.type) {
    case 'start': {
      if (state.phase !== 'idle') return state;
      return {
        ...state,
        phase: 'connecting',
        kindIndex: 0,
        progress: 0,
        kinds: waitingKinds(),
      };
    }

    case 'connected': {
      if (state.phase !== 'connecting') return state;
      return { ...state, phase: 'authenticating' };
    }

    case 'authenticated': {
      if (state.phase !== 'authenticating') return state;
      if (state.syncedOnce) return { ...state, phase: 'nothingNew' };
      return { ...state, phase: 'fetching', kindIndex: 0, kinds: pullingKinds(state.kinds, 0) };
    }

    case 'kindProgress': {
      if (state.phase !== 'fetching') return state;
      const ceiling = (state.kindIndex + 1) * KIND_SLICE;
      const target = state.kindIndex * KIND_SLICE + clampFraction(event.fraction) * KIND_SLICE;
      const progress = Math.max(state.progress, Math.min(target, ceiling));
      if (progress === state.progress) return state;
      return { ...state, progress };
    }

    case 'kindDone': {
      if (state.phase !== 'fetching') return state;
      const done = state.kindIndex;
      const kind = SYNC_KINDS[done];
      if (!kind) return state;
      const kinds = state.kinds.map<SyncKindState>((entry, index) =>
        index === done ? { ...entry, status: 'done', rows: kind.rows } : entry,
      );
      const nextIndex = done + 1;
      const progress = Math.max(state.progress, nextIndex * KIND_SLICE);
      if (nextIndex >= SYNC_KINDS.length) {
        return { ...state, phase: 'uploading', kindIndex: nextIndex, progress, kinds };
      }
      return {
        ...state,
        kindIndex: nextIndex,
        progress,
        kinds: pullingKinds(kinds, nextIndex),
      };
    }

    case 'uploadProgress': {
      if (state.phase !== 'uploading') return state;
      const target = 80 + clampFraction(event.fraction) * 20;
      const progress = Math.max(state.progress, Math.min(target, 100));
      if (progress === state.progress) return state;
      return { ...state, progress };
    }

    case 'uploadDone': {
      if (state.phase !== 'uploading') return state;
      return {
        ...state,
        phase: 'complete',
        dataset: 'post',
        progress: 100,
        kindIndex: SYNC_KINDS.length,
        syncedOnce: true,
      };
    }

    case 'settle': {
      if (state.phase !== 'complete' && state.phase !== 'nothingNew') return state;
      return {
        ...state,
        phase: 'idle',
        kindIndex: 0,
        progress: 0,
        kinds: waitingKinds(),
      };
    }
  }
}
