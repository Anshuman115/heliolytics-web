'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import type { DashboardData, LoadState } from '@shared/lib/dashboard/context';

type Load = DashboardData['load'];

/**
 * The load states as one object that changes only when a status does, so that the cards are not
 * drawn again for every read that starts or ends. A retry goes to the state of the latest render.
 */
export function useSteadyLoad(load: Load): Load {
  const latest = useRef(load);
  useLayoutEffect(() => {
    latest.current = load;
  });
  const statuses = Object.entries(load)
    .map(([group, state]) => `${group}:${state.status}`)
    .join();

  return useMemo(() => {
    const entries = statuses.split(',').map((entry) => {
      const [group, status] = entry.split(':') as [keyof Load, LoadState['status']];
      const retry = () => {
        const state = latest.current[group];
        if (state.status === 'failed') state.retry();
      };
      return [group, status === 'failed' ? { status, retry } : { status }];
    });
    return Object.fromEntries(entries) as Load;
  }, [statuses]);
}
