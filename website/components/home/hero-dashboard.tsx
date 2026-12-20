'use client';

import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { HeroDashboardFallback } from '@/components/home/hero-dashboard-fallback';

const loadReplica = () => import('@/components/dashboard/dashboard-replica');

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

/**
 * The dashboard replica, after the first largest paint.
 *
 * The exported HTML is the static fallback, and the replica's chunk — with the
 * chart library behind it — is imported only once the biggest element has
 * painted, so it never competes with the page's first render. Browsers without
 * LCP entries start it on the load event instead; either way the swap is at
 * the fallback's size, so nothing shifts.
 */
export function HeroDashboard() {
  const [Replica, setReplica] = useState<ComponentType | null>(null);

  useEffect(() => {
    let cancelled = false;
    const start = () => {
      loadReplica()
        .then((module) => {
          if (!cancelled) setReplica(() => module.DashboardReplica);
        })
        .catch(() => {
          // The fallback stays; the boundary only covers a replica that throws.
        });
    };
    const idle = () => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 250 });
      else setTimeout(start, 1);
    };

    if (document.readyState === 'complete') {
      idle();
      return () => {
        cancelled = true;
      };
    }

    if (typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes?.includes('largest-contentful-paint')) {
      window.addEventListener('load', idle, { once: true });
      return () => {
        cancelled = true;
        window.removeEventListener('load', idle);
      };
    }

    const observer = new PerformanceObserver((list) => {
      if (list.getEntries().length === 0) return;
      observer.disconnect();
      idle();
    });
    observer.observe({ type: 'largest-contentful-paint', buffered: true });

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  if (!Replica) return <HeroDashboardFallback />;
  return (
    <DashboardBoundary>
      <Replica />
    </DashboardBoundary>
  );
}
