'use client';

import { useState } from 'react';
import type { DashboardData } from '@shared/lib/dashboard/context';
import {
  selectDay,
  selectRange,
  selectTab,
  stepWindow,
  type DashboardSelection,
} from '@shared/lib/dashboard/selection';

/** The dashboard's selection over the days from `first` to `latest`, and what moves it. */
export function useSelection(start: DashboardSelection, first: string, latest: string) {
  const [selection, setSelection] = useState(start);
  const actions: DashboardData['actions'] = {
    setTab: (tab) => setSelection((current) => selectTab(current, tab)),
    setDay: (day) => setSelection((current) => selectDay(current, day, first, latest)),
    setRange: (range) => setSelection((current) => selectRange(current, range, first, latest)),
    stepWindow: (direction) => setSelection((current) => stepWindow(current, direction, first, latest)),
  };
  return [selection, actions] as const;
}
