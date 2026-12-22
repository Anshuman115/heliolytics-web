'use client';

import { useDemoState } from '@shared/lib/store';
import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';
import { BodyScreen } from '../detail/body';
import { DayScreen } from '../detail/day';
import { HrvScreen } from '../detail/hrv';
import { NightScreen } from '../detail/night';
import { RecoveryScreen } from '../detail/recovery';
import { SleepScoreScreen } from '../detail/sleep-score';
import { StressScreen } from '../detail/stress';
import { WorkoutScreen } from '../detail/workout';

/**
 * Day, Night, Sleep score, Recovery, Body, Stress, HRV and workout detail. Each
 * screen reads its day from the route that pushed it and falls back to the
 * phone's day, so `#phone=<id>` opens it on Today's day.
 */
export function DetailScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  const stack = useDemoState((state) => state.phone.stack);
  const phoneDay = useDemoState((state) => state.phone.day);
  const route = stack.findLast((entry) => entry.id === screen.id);
  const day = route?.params?.day ?? phoneDay;

  switch (screen.id) {
    case 'day':
      return <DayScreen day={day} onBack={onBack} />;
    case 'night':
      return <NightScreen day={day} onBack={onBack} />;
    case 'sleep-score':
      return <SleepScoreScreen day={day} onBack={onBack} />;
    case 'recovery':
      return <RecoveryScreen day={day} onBack={onBack} />;
    case 'body':
      return <BodyScreen day={day} onBack={onBack} />;
    case 'stress':
      return <StressScreen day={day} onBack={onBack} />;
    case 'hrv':
      return <HrvScreen day={day} onBack={onBack} />;
    case 'workout':
      return <WorkoutScreen day={day} id={route?.params?.id} onBack={onBack} />;
    default:
      return <InProgressScreen screen={screen} onBack={onBack} />;
  }
}
