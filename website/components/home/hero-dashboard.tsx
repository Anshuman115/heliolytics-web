'use client';

import dynamic from 'next/dynamic';
import { Component, type ReactNode } from 'react';
import { HeroDashboardFallback } from '@/components/home/hero-dashboard-fallback';

// SSR stays on, so the replica's first frame is in the exported HTML. The replica ships as its own chunk.
const DashboardReplica = dynamic(
  () => import('@/components/dashboard/dashboard-replica').then((m) => m.DashboardReplica),
  { loading: () => <HeroDashboardFallback /> },
);

/** If the replica chunk fails to load, keep a static frame instead of removing the dashboard. */
class DashboardBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <HeroDashboardFallback /> : this.props.children;
  }
}

export function HeroDashboard() {
  return (
    <DashboardBoundary>
      <DashboardReplica />
    </DashboardBoundary>
  );
}
