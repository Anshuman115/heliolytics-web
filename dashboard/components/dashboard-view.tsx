'use client';

import type { ReactNode } from 'react';
import { Brand } from '@shared/components/brand';
import {
  DashboardPanels,
  DashboardTabBar,
  DashboardTabContent,
  DashboardTabs,
  RangeSwitch,
} from '@shared/components/dashboard/dashboard-tabs';
import { SyncStatus } from '@shared/components/dashboard/sync-status';
import { useDashboard } from '@shared/lib/dashboard/context';
import { istStamp } from '@shared/lib/dates';
import { formatDayShort, formatIst } from '@shared/lib/format';

/**
 * The full-window dashboard under its header. `account` is what sits at the
 * header's end; `sample` marks the data as not the reader's own.
 */
export function DashboardView({ account, sample = false }: { account: ReactNode; sample?: boolean }) {
  return (
    <DashboardTabs className="min-h-svh gap-0 text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto grid max-w-content grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-2 px-3 py-2 [grid-template-areas:'brand_range_account'_'tabs_tabs_tabs'_'status_status_status'] md:gap-x-6 md:gap-y-3 md:px-5 md:py-3 md:[grid-template-areas:'brand_status_account'_'tabs_tabs_range']">
          <Brand kind="wordmark" height={16} priority className="[grid-area:brand] md:h-5 md:w-auto" />
          <div className="min-w-0 [grid-area:status]">
            <HeaderStatus sample={sample} />
          </div>
          <div className="flex items-center justify-end gap-3 [grid-area:account]">
            {sample && (
              <span className="hidden rounded-pill border border-line px-2.5 py-1 text-caption font-medium text-mut md:inline">
                Sample data
              </span>
            )}
            {account}
          </div>
          <DashboardTabBar className="[grid-area:tabs] group-data-[orientation=horizontal]/tabs:h-11 md:w-fit" />
          <RangeSwitch className="justify-self-end [grid-area:range]" />
        </div>
      </header>
      <main>
        <DashboardTabContent className="mx-auto w-full max-w-content px-3 pt-3 pb-16 md:px-5 md:pt-5">
          <h1 className="sr-only">Heliolytics dashboard</h1>
          <DashboardPanels />
        </DashboardTabContent>
      </main>
    </DashboardTabs>
  );
}

/** The full sync line where there is room, otherwise a short one. */
function HeaderStatus({ sample }: { sample: boolean }) {
  const { dataThrough, lastIngest } = useDashboard().sync;

  return (
    <div role="status">
      <div className="hidden lg:block">
        <SyncStatus />
      </div>
      <p className="flex items-center gap-2 text-sm text-mut lg:hidden">
        <span aria-hidden className="size-2 shrink-0 rounded-pill bg-ac" />
        <span>
          {dataThrough === null ? 'Last ingest unknown' : `Data through ${formatDayShort(dataThrough)}`}
          {lastIngest !== null && <span className="hidden md:inline">, last ingest {formatIst(istStamp(lastIngest))} IST</span>}
          {sample && <span className="md:hidden"> · Sample data</span>}
        </span>
      </p>
    </div>
  );
}
