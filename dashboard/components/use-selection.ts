'use client';

import { useMemo, useState } from 'react';
import type { DashboardData } from '@shared/lib/dashboard/context';
import {
  keepInside,
  selectDay,
  selectRange,
  selectTab,
  stepWindow,
  type DashboardSelection,
} from '@shared/lib/dashboard/selection';

/** The dashboard's selection over the days from `first` to `latest`, and what moves it. */
export function useSelection(start: DashboardSelection, first: string, latest: string) {
  const [stored, setSelection] = useState(start);
  const selection = keepInside(stored, first, latest);
  const actions = useMemo((): DashboardData['actions'] => {
    const move = (to: (current: DashboardSelection) => DashboardSelection) =>
      setSelection((current) => to(keepInside(current, first, latest)));
    return {
      setTab: (tab) => move((current) => selectTab(current, tab)),
      setDay: (day) => move((current) => selectDay(current, day, first, latest)),
      setRange: (range) => move((current) => selectRange(current, range, first, latest)),
      stepWindow: (direction) => move((current) => stepWindow(current, direction, first, latest)),
    };
  }, [first, latest]);
  return [selection, actions] as const;
}
