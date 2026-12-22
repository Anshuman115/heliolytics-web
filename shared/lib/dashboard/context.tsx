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
  sync: {
    syncing: boolean;
    lastIngest: number | null;
    dataThrough: string | null;
    streams: number | null;
  };
  numberStyle: NumberStyle;
  load: Record<'daily' | 'sleep' | 'activities' | 'heartRate' | 'skinTemperature' | 'sync', LoadState>;
};

const DashboardContext = createContext<DashboardData | null>(null);

export function DashboardProvider({ value, children }: { value: DashboardData; children: ReactNode }) {
  return <DashboardContext value={value}>{children}</DashboardContext>;
}

export function useDashboard(): DashboardData {
  const data = useContext(DashboardContext);
  if (!data) throw new Error('useDashboard needs a DashboardProvider above it');
  return data;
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
