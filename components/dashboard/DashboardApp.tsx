'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import type { Snapshot } from '@/lib/api/types';
import { BrandMark } from '@/components/BrandMark';
import { formatDayKey, istDayKey } from '@/lib/dates';
import { DASHBOARD_RANGES, selectDashboardView, SNAPSHOT_DAYS, type DashboardRange } from './model';
import { ActivityView } from './ActivityView';
import { OverviewView } from './OverviewView';
import { SignOutButton } from './SignOutButton';
import { SleepView } from './SleepView';
import { VitalsView } from './VitalsView';

const TAB_LABELS = {
  overview: 'Overview',
  sleep: 'Sleep',
  activity: 'Activity',
  vitals: 'Vitals',
} as const;
type Tab = keyof typeof TAB_LABELS;
const TABS = Object.keys(TAB_LABELS) as Tab[];

export function DashboardApp({ snapshot }: { snapshot: Snapshot }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [range, setRange] = useState<DashboardRange>(SNAPSHOT_DAYS);
  const [requestedDay, setRequestedDay] = useState<string | null>(null);

  const view = selectDashboardView(snapshot, range, requestedDay);
  const { dayKeys, selectedKey, day } = view;
  const isToday = selectedKey !== null && selectedKey === istDayKey();
  const panels: Record<Tab, ReactNode> = {
    overview: <OverviewView dayKey={selectedKey} day={day} days={view.days} series={view.series} isToday={isToday} />,
    sleep: <SleepView dayKey={selectedKey} sleepDay={view.sleepDay} day={day} trend={view.days} />,
    activity: <ActivityView dayKey={selectedKey} days={view.days} activities={view.activities} />,
    vitals: <VitalsView dayKey={selectedKey} day={day} dayHr={view.dayHr} series={view.series} temperature={view.temperature} />,
  };

  return (
    <div className="fade-up">
      <header className="mb-6 flex flex-col gap-5 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <Link href="/" aria-label="Heliolytics dashboard" className="rounded-lg"><BrandMark /></Link>
        <div className="flex items-center gap-2 lg:justify-end"><span className="hidden text-xs text-slate-500 sm:block">Private health console</span><SignOutButton /></div>
      </header>

      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="eyebrow mb-2">Your health, clearly</p>
          <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">The daily picture</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">One calm view of recovery, sleep, movement, and the signals behind them.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-2xl border border-white/10 bg-black/10 p-1">
            {TABS.map((item) => (
              <button key={item} type="button" onClick={() => setTab(item)} aria-pressed={tab === item} className="surface-button border-transparent px-3 py-2 text-xs sm:text-sm">
                {TAB_LABELS[item]}
              </button>
            ))}
          </div>
          <div className="flex gap-1 rounded-2xl border border-white/10 bg-black/10 p-1">
            {DASHBOARD_RANGES.map((count) => (
              <button
                key={count}
                type="button"
                // Pin the day this range resolves to, so switching back never revives an older selection.
                onClick={() => {
                  setRange(count);
                  setRequestedDay(selectDashboardView(snapshot, count, requestedDay).selectedKey);
                }}
                aria-pressed={range === count}
                className="surface-button border-transparent px-2.5 py-2 text-xs"
              >
                {count}d
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/10 px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-slate-400"><span className="h-2 w-2 rounded-full bg-emerald-300" /> Showing <strong className="text-white">{range} days</strong> of your trends</div>
        {dayKeys.length > 0 ? (
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
            Day
            <select value={selectedKey ?? ''} onChange={(event) => setRequestedDay(event.target.value)} className="rounded-lg border border-white/10 bg-slate-950/50 px-3 py-2 text-sm font-medium normal-case tracking-normal text-white outline-none focus:ring-2 focus:ring-emerald-300/60">
              {dayKeys.map((key) => <option key={key} value={key}>{formatDayKey(key)}</option>)}
            </select>
          </label>
        ) : null}
      </div>

      {panels[tab]}
    </div>
  );
}
