'use client';

import { useState, type ReactNode } from 'react';
import { DashboardProvider, type LoadState, type SyncFacts } from '@shared/lib/dashboard/context';
import { addDays } from '@shared/lib/dates';
import { HISTORY_DAYS } from '@/lib/server/blocks';
import type { Session } from '@/lib/server/session';
import { DashboardView } from './dashboard-view';
import { useSelection } from './use-selection';
import { useServerDays } from './use-server-days';

const READY: LoadState = { status: 'ready' };

/** Feeds the shared cards from the owner's server. `latest` is the newest day it has data for. */
export function LiveData({
  session,
  latest,
  facts,
  account,
}: {
  session: Session;
  latest: string;
  facts: SyncFacts;
  account: ReactNode;
}) {
  const [anchor] = useState(latest);
  const [selection, actions] = useSelection(
    { tab: 'overview', day: latest, range: 30, windowEnd: latest },
    addDays(latest, 1 - HISTORY_DAYS),
    latest,
  );
  const { days, load } = useServerDays(session, anchor, latest, selection.windowEnd);
  // The day charts have no samples yet, so their groups have nothing to wait for.
  const groups = { ...load, heartRate: READY, skinTemperature: READY, sync: READY };

  return (
    <DashboardProvider value={{ days, selection, actions, numberStyle: 'plain', load: groups }} sync={facts}>
      <DashboardView account={account} />
    </DashboardProvider>
  );
}
