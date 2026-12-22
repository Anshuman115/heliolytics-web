'use client';

import { useDemoDataset, useDemoState } from '@shared/lib/store';
import { InProgressScreen } from '../screen-frame';
import type { PhoneScreenDef } from '../screen-registry';
import { AllMetricsScreen } from '../metrics/all-metrics';
import { MetricPageFor } from '../metrics/pages';

/** All metrics and the sixteen health metric pages. */
export function MetricScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  const route = useDemoState((state) => state.phone.stack[state.phone.stack.length - 1]);
  const phoneDay = useDemoState((state) => state.phone.day);
  const dataset = useDemoDataset();
  const day = route?.id === screen.id ? (route.params?.day ?? phoneDay) : phoneDay;

  if (screen.id === 'all-metrics') {
    return <AllMetricsScreen screen={screen} onBack={onBack} dataset={dataset} day={day} />;
  }

  const page = <MetricPageFor screen={screen} onBack={onBack} dataset={dataset} day={day} />;
  return page ?? <InProgressScreen screen={screen} onBack={onBack} />;
}
