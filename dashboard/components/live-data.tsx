'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { combineLoad, DashboardProvider, type LoadState, type SyncFacts } from '@shared/lib/dashboard/context';
import { addDays } from '@shared/lib/dates';
import { HISTORY_DAYS } from '@/lib/server/blocks';
import { withSamples } from '@/lib/server/health';
import { loadState, type Read } from '@/lib/server/reads';
import { DashboardView } from './dashboard-view';
import { FailureBanner } from './failure-banner';
import { useSelection } from './use-selection';
import { useServerDays } from './use-server-days';
import { useServerVitals } from './use-server-vitals';
import { useSteadyLoad } from './use-steady-load';

const READY: LoadState = { status: 'ready' };

/** Feeds the shared cards from the owner's server. `latest` is the newest day it has data for. */
export function LiveData({
  latest,
  coverage,
  facts,
  account,
}: {
  latest: string;
  /** The read that `latest` and `facts` come from. */
  coverage: Read;
  facts: SyncFacts;
  account: ReactNode;
}) {
  const [anchor] = useState(latest);
  const [selection, actions] = useSelection(
    { tab: 'overview', day: latest, range: 30, windowEnd: latest },
    addDays(latest, 1 - HISTORY_DAYS),
    latest,
  );
  const { days, load, reads } = useServerDays(anchor, latest, selection.windowEnd, selection.day);
  const onVitals = selection.tab === 'vitals';
  const { heartRate, temperature } = useServerVitals(selection.day, onVitals);
  const shown = useMemo(
    () => withSamples(days, selection.day, heartRate.samples, temperature.samples),
    [days, selection.day, heartRate.samples, temperature.samples],
  );
  const groups = useSteadyLoad({
    ...load,
    heartRate: loadState([heartRate.read]),
    // Which samples belong to the night is told by the sleep group.
    skinTemperature: combineLoad(load.sleep, loadState([temperature.read])),
    sync: READY,
  });
  const value = useMemo(
    () => ({ days: shown, selection, actions, numberStyle: 'plain' as const, load: groups }),
    [shown, selection, actions, groups],
  );
  const onScreen = [coverage, ...reads, ...(onVitals ? [heartRate.read, temperature.read] : [])];

  return (
    <DashboardProvider value={value} sync={facts}>
      <DashboardView account={account} banner={<FailureBanner reads={onScreen} />} />
    </DashboardProvider>
  );
}
