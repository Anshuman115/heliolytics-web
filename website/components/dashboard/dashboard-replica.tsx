'use client';

import { Brand } from '@shared/components/brand';
import {
  DashboardPanels,
  DashboardTabBar,
  DashboardTabContent,
  DashboardTabs,
  RangeSwitch,
} from '@shared/components/dashboard/dashboard-tabs';
import { SyncStatus } from '@shared/components/dashboard/sync-status';
import { DemoDashboardProvider } from './demo-dashboard-provider';
import { FRAME_HEIGHT } from './frame-height';

/**
 * The interactive dashboard replica. Everything it shows comes from the shared
 * demo store and the deterministic demo dataset; there is no network request.
 * The initial state is identical on server and client.
 */
export function DashboardReplica() {
  return (
    <DemoDashboardProvider>
      <section
        aria-label="Interactive demo dashboard (sample data)"
        className={`flex w-full min-w-0 flex-col gap-4 rounded-screen border border-line bg-bg p-3 text-ink md:p-5 ${FRAME_HEIGHT}`}
      >
        <DashboardTabs className="min-h-0 flex-1 gap-4 md:gap-1">
          <div className="flex shrink-0 flex-col gap-3">
            <Brand kind="wordmark" height={17} decorative />
            <DashboardTabBar className="h-11 sm:w-fit" />

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <SyncStatus />
              <div className="flex items-center gap-3">
                <span className="rounded-pill border border-line px-2.5 py-1 text-caption font-medium text-mut">Sample data</span>
                <RangeSwitch />
              </div>
            </div>
          </div>

          <DashboardTabContent className="min-h-0">
            {/* From 768px the header stays put and the panel scrolls here; below that the frame takes its natural height.
                The gutter puts the thin scrollbar in the frame padding and keeps focus rings from being clipped;
                the edge fades show that the panel continues and soften the crop under the header. */}
            <div className="md:-ml-1 md:-mr-3 md:h-full md:overflow-y-auto md:pt-3 md:pr-3 md:pb-7 md:pl-1 md:[mask-image:linear-gradient(to_bottom,transparent,black_12px,black_calc(100%-28px),transparent)] md:[scrollbar-color:color-mix(in_srgb,var(--mut)_40%,transparent)_transparent] md:[scrollbar-width:thin]">
              <DashboardPanels />
            </div>
          </DashboardTabContent>
        </DashboardTabs>
      </section>
    </DemoDashboardProvider>
  );
}
