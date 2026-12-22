'use client';

import { useState, type ReactNode } from 'react';
import { DashboardProvider, type DashboardData, type LoadState, type SyncFacts } from '@shared/lib/dashboard/context';
import {
  selectDay,
  selectRange,
  selectTab,
  stepWindow,
  type DashboardSelection,
} from '@shared/lib/dashboard/selection';
import { COVERAGE, DAYS, FIRST_DAY, LATEST_DAY, LATEST_SCORED_DAY } from '@/lib/demo';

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

const SYNC: SyncFacts = {
  syncing: false,
  lastIngest: Date.parse(COVERAGE.lastIngest),
  dataThrough: COVERAGE.dataThrough,
  streams: COVERAGE.streams,
};

const START: DashboardSelection = { tab: 'overview', day: LATEST_SCORED_DAY, range: 30, windowEnd: LATEST_SCORED_DAY };

/** Feeds the shared cards from the sample data. */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState(START);
  const actions: DashboardData['actions'] = {
    setTab: (tab) => setSelection((current) => selectTab(current, tab)),
    setDay: (day) => setSelection((current) => selectDay(current, day, FIRST_DAY, LATEST_DAY)),
    setRange: (range) => setSelection((current) => selectRange(current, range, FIRST_DAY, LATEST_DAY)),
    stepWindow: (direction) => setSelection((current) => stepWindow(current, direction, FIRST_DAY, LATEST_DAY)),
  };

  return (
    <DashboardProvider value={{ days: DAYS, selection, actions, numberStyle: 'plain', load: LOAD }} sync={SYNC}>
      {children}
    </DashboardProvider>
  );
}
