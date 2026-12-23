'use client';

import { memo, type ComponentProps, type ComponentType } from 'react';
import { AnimatedBackground } from '@shared/components/motion/animated-background';
import { TransitionPanel } from '@shared/components/motion/transition-panel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shared/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@shared/components/ui/toggle-group';
import { useDashboard } from '@shared/lib/dashboard/context';
import type { DashboardRange, DashboardTab } from '@shared/lib/dashboard/selection';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { cn } from '@shared/lib/utils';
import { ActivityPanel } from './activity-panel';
import { OverviewPanel } from './overview-panel';
import { SleepPanel } from './sleep-panel';
import { VitalsPanel } from './vitals-panel';

const TABS: { id: DashboardTab; label: string; Panel: ComponentType<{ dayPicker?: boolean }> }[] = [
  { id: 'overview', label: 'Overview', Panel: OverviewPanel },
  { id: 'sleep', label: 'Sleep', Panel: SleepPanel },
  { id: 'activity', label: 'Activity', Panel: ActivityPanel },
  { id: 'vitals', label: 'Vitals', Panel: VitalsPanel },
];

const PANEL_VARIANTS = {
  enter: { opacity: 0, y: 8 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};
const INSTANT_VARIANTS = { enter: { opacity: 1 }, center: { opacity: 1 }, exit: { opacity: 1 } };

/** The tabs root; the tab bar and the content go inside it. */
export function DashboardTabs(props: Omit<ComponentProps<typeof Tabs>, 'value' | 'onValueChange'>) {
  const { selection, actions } = useDashboard();
  return <Tabs value={selection.tab} onValueChange={(value) => actions.setTab(value as DashboardTab)} {...props} />;
}

export function DashboardTabBar({ className }: { className?: string }) {
  const { tab } = useDashboard().selection;
  const reduced = usePrefersReducedMotion();

  return (
    <TabsList aria-label="Dashboard views" className={cn('w-full gap-0 rounded-pill bg-well p-1', className)}>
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
  );
}

export function RangeSwitch({ className }: { className?: string }) {
  const { selection, actions } = useDashboard();

  return (
    <ToggleGroup
      type="single"
      value={String(selection.range)}
      onValueChange={(value) => value && actions.setRange(Number(value) as DashboardRange)}
      aria-label="Range"
      className={cn('rounded-pill bg-well p-1', className)}
    >
      {[7, 30].map((days) => (
        <ToggleGroupItem
          key={days}
          value={String(days)}
          aria-label={`Last ${days} days`}
          className="h-8 rounded-pill px-3 text-sm text-mut data-[state=on]:bg-navon data-[state=on]:text-ink"
        >
          {days}d
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** The tabpanel of the selected tab. */
export function DashboardTabContent(props: Omit<ComponentProps<typeof TabsContent>, 'value'>) {
  const { tab } = useDashboard().selection;
  return <TabsContent value={tab} forceMount {...props} />;
}

/** The selected view, animated when the tab changes. `vitalsDayPicker` lets a day be picked on Vitals too. Drawn again only with the data. */
export const DashboardPanels = memo(function DashboardPanels({ vitalsDayPicker }: { vitalsDayPicker?: boolean }) {
  const { tab } = useDashboard().selection;
  const reduced = usePrefersReducedMotion();

  return (
    <TransitionPanel
      activeIndex={Math.max(0, TABS.findIndex((entry) => entry.id === tab))}
      variants={reduced ? INSTANT_VARIANTS : PANEL_VARIANTS}
      transition={reduced ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
    >
      {TABS.map(({ id, Panel }) => (
        <Panel key={id} dayPicker={id === 'vitals' && vitalsDayPicker} />
      ))}
    </TransitionPanel>
  );
});
