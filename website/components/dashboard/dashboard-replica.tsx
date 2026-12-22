'use client';

import { Brand } from '@shared/components/brand';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import type { ReactElement } from 'react';
import { AnimatedBackground } from '@/components/motion/animated-background';
import { TransitionPanel } from '@/components/motion/transition-panel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { DashboardRange, DashboardTab } from '@shared/lib/dashboard/selection';
import { demoActions, useDemoState } from '@/lib/store';
import { DemoDashboardProvider } from './demo-dashboard-provider';
import { ActivityPanel } from '@shared/components/dashboard/activity-panel';
import { FRAME_HEIGHT } from './frame-height';
import { OverviewPanel } from '@shared/components/dashboard/overview-panel';
import { SleepPanel } from '@shared/components/dashboard/sleep-panel';
import { SyncStatus } from '@shared/components/dashboard/sync-status';
import { VitalsPanel } from '@shared/components/dashboard/vitals-panel';

const TABS: { id: DashboardTab; label: string; panel: ReactElement }[] = [
  { id: 'overview', label: 'Overview', panel: <OverviewPanel /> },
  { id: 'sleep', label: 'Sleep', panel: <SleepPanel /> },
  { id: 'activity', label: 'Activity', panel: <ActivityPanel /> },
  { id: 'vitals', label: 'Vitals', panel: <VitalsPanel /> },
];

const PANEL_VARIANTS = {
  enter: { opacity: 0, y: 8 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};
const INSTANT_VARIANTS = { enter: { opacity: 1 }, center: { opacity: 1 }, exit: { opacity: 1 } };

/**
 * The interactive dashboard replica. Everything it shows comes from the shared
 * demo store and the deterministic demo dataset; there is no network request.
 * The initial state is identical on server and client.
 */
export function DashboardReplica() {
  const { tab, range } = useDemoState((state) => state.dashboard);
  const reduced = usePrefersReducedMotion();
  const activeIndex = Math.max(0, TABS.findIndex((entry) => entry.id === tab));

  return (
    <DemoDashboardProvider>
      <section
        aria-label="Interactive demo dashboard (sample data)"
        className={`flex w-full min-w-0 flex-col gap-4 rounded-screen border border-line bg-bg p-3 text-ink md:p-5 ${FRAME_HEIGHT}`}
      >
        <Tabs value={tab} onValueChange={(value) => demoActions.setTab(value as DashboardTab)} className="min-h-0 flex-1 gap-4 md:gap-1">
          <div className="flex shrink-0 flex-col gap-3">
            <Brand kind="wordmark" height={17} decorative />
            <TabsList aria-label="Dashboard views" className="h-11 w-full gap-0 rounded-pill bg-well p-1 sm:w-fit">
              <AnimatedBackground
                defaultValue={tab}
                className="rounded-pill bg-navon"
                transition={reduced ? { duration: 0 } : { type: 'spring', bounce: 0.1, duration: 0.35 }}
              >
                {TABS.map((entry) => (
                  <TabsTrigger
                    key={entry.id}
                    value={entry.id}
                    data-id={entry.id}
                    className="h-9 flex-1 rounded-pill border-0 px-3 text-label data-[state=active]:bg-transparent data-[state=active]:text-ink data-[state=active]:shadow-none sm:px-5 sm:text-body dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-transparent"
                  >
                    {entry.label}
                  </TabsTrigger>
                ))}
              </AnimatedBackground>
            </TabsList>
  
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <SyncStatus />
              <div className="flex items-center gap-3">
                <span className="rounded-pill border border-line px-2.5 py-1 text-caption font-medium text-mut">Sample data</span>
                <ToggleGroup
                  type="single"
                  value={String(range)}
                  onValueChange={(value) => value && demoActions.setRange(Number(value) as DashboardRange)}
                  aria-label="Range"
                  className="rounded-pill bg-well p-1"
                >
                  {[7, 30].map((days) => (
                    <ToggleGroupItem
                      key={days}
                      value={String(days)}
                      aria-label={`Last ${days} days`}
                      className="h-8 rounded-pill px-3 text-sm data-[state=on]:bg-navon data-[state=on]:text-ink"
                    >
                      {days}d
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            </div>
          </div>
  
          <TabsContent value={tab} forceMount className="min-h-0">
            {/* From 768px the header stays put and the panel scrolls here; below that the frame takes its natural height.
                The gutter puts the thin scrollbar in the frame padding and keeps focus rings from being clipped;
                the edge fades show that the panel continues and soften the crop under the header. */}
            <div className="md:-ml-1 md:-mr-3 md:h-full md:overflow-y-auto md:pt-3 md:pr-3 md:pb-7 md:pl-1 md:[mask-image:linear-gradient(to_bottom,transparent,black_12px,black_calc(100%-28px),transparent)] md:[scrollbar-color:color-mix(in_srgb,var(--mut)_40%,transparent)_transparent] md:[scrollbar-width:thin]">
              <TransitionPanel
                activeIndex={activeIndex}
                variants={reduced ? INSTANT_VARIANTS : PANEL_VARIANTS}
                transition={reduced ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
              >
                {TABS.map((entry) => entry.panel)}
              </TransitionPanel>
            </div>
          </TabsContent>
        </Tabs>
      </section>
    </DemoDashboardProvider>
  );
}
