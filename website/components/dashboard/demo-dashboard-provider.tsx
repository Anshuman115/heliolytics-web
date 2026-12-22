'use client';

import type { ReactNode } from 'react';
import { DashboardProvider, type DashboardData, type LoadState } from '@shared/lib/dashboard/context';
import { healthDays } from '@shared/lib/demo';
import { demoActions, useDemoDataset, useDemoState } from '@/lib/store';
import { isSyncRunningPhase } from '@/lib/store/sync-driver';

const READY: LoadState = { status: 'ready' };

/** The demo data is in the page, so every group is ready. */
const LOAD: DashboardData['load'] = {
  daily: READY,
  sleep: READY,
  activities: READY,
  heartRate: READY,
  skinTemperature: READY,
  sync: READY,
};

const ACTIONS: DashboardData['actions'] = demoActions;

/** Feeds the shared cards from the website's demo store. */
export function DemoDashboardProvider({ children }: { children: ReactNode }) {
  const dataset = useDemoDataset();
  const selection = useDemoState((state) => state.dashboard);
  const numberStyle = useDemoState((state) => state.numberStyle);
  const syncing = useDemoState((state) => isSyncRunningPhase(state.sync.phase));
  const { lastIngest, dataThrough, streams } = dataset.coverage;

  return (
    <DashboardProvider
      value={{
        days: healthDays(dataset),
        selection,
        actions: ACTIONS,
        sync: { syncing, lastIngest: Date.parse(lastIngest), dataThrough, streams },
        numberStyle,
        load: LOAD,
      }}
    >
      {children}
    </DashboardProvider>
  );
}
