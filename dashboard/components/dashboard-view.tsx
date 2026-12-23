'use client';

import type { ReactNode } from 'react';
import { DashboardPanels, DashboardTabContent, DashboardTabs } from '@shared/components/dashboard/dashboard-tabs';
import { SyncStatus } from '@shared/components/dashboard/sync-status';
import { DashboardHeader } from './dashboard-header';

/**
 * The full-window dashboard under its header. `account` is what sits at the
 * header's end; `banner` comes right under it; `sample` marks the data as not the reader's own.
 */
export function DashboardView({
  account,
  banner,
  sample = false,
}: {
  account: ReactNode;
  banner?: ReactNode;
  sample?: boolean;
}) {
  return (
    <DashboardTabs className="min-h-svh gap-0 text-ink">
      <DashboardHeader
        views
        sample={sample}
        account={account}
        status={(compact) => <SyncStatus compact={compact} note={sample ? 'Sample data' : undefined} />}
      />
      {banner}
      <main>
        <DashboardTabContent className="mx-auto w-full max-w-content px-3 pt-3 pb-16 md:px-5 md:pt-5">
          <h1 className="sr-only">Heliolytics dashboard</h1>
          <h2 className="sr-only">Health data</h2>
          <DashboardPanels vitalsDayPicker />
        </DashboardTabContent>
      </main>
    </DashboardTabs>
  );
}
