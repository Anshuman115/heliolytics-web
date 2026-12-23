'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { HealthDay } from '../health/types';
import type { DashboardRange, DashboardSelection, DashboardTab } from './selection';

export type NumberStyle = 'plain' | 'dots';

export type LoadState = { status: 'loading' } | { status: 'ready' } | { status: 'failed'; retry: () => void };

export type DashboardData = {
  /** One entry per calendar day, oldest first, unrecorded days included. */
  days: readonly HealthDay[];
  selection: DashboardSelection;
  actions: {
    setTab: (tab: DashboardTab) => void;
    setDay: (day: string) => void;
    setRange: (range: DashboardRange) => void;
    stepWindow: (direction: 'prev' | 'next') => void;
  };
  numberStyle: NumberStyle;
  load: Record<'daily' | 'sleep' | 'activities' | 'heartRate' | 'skinTemperature' | 'sync', LoadState>;
};

export type SyncFacts = {
  syncing: boolean;
  /** The data on screen is being asked for again. */
  refreshing?: boolean;
  lastIngest: number | null;
  dataThrough: string | null;
  streams: number | null;
};

const DashboardContext = createContext<DashboardData | null>(null);
// Apart from the data, so a sync that starts or ends does not redraw every chart.
const SyncContext = createContext<SyncFacts | null>(null);

export function DashboardProvider({ value, sync, children }: { value: DashboardData; sync: SyncFacts; children: ReactNode }) {
  return (
    <DashboardContext value={value}>
      <SyncContext value={sync}>{children}</SyncContext>
    </DashboardContext>
  );
}

export function useDashboard(): DashboardData {
  const data = useContext(DashboardContext);
  if (!data) throw new Error('useDashboard needs a DashboardProvider above it');
  return data;
}

export function useSyncFacts(): SyncFacts {
  const sync = useContext(SyncContext);
  if (!sync) throw new Error('useSyncFacts needs a DashboardProvider above it');
  return sync;
}

/** One state for a card that needs two groups: failed wins, then loading. Retry repeats the failed reads. */
export function combineLoad(first: LoadState, second: LoadState): LoadState {
  if (first.status === 'failed' && second.status === 'failed') {
    return {
      status: 'failed',
      retry: () => {
        first.retry();
        second.retry();
      },
    };
  }
  if (first.status === 'failed') return first;
  if (second.status === 'failed') return second;
  return first.status === 'loading' ? first : second;
}
