'use client';

import { TooltipProvider } from '@shared/components/ui/tooltip';

import { InProgressScreen } from '../screen-frame';
import type { PhoneScreenDef } from '../screen-registry';
import { dataScreens } from './data';
import { goalScreens } from './goals';
import type { LayoutScreenDef } from './parts';
import { sleepScreens } from './sleep';
import { strapScreens } from './strap';
import { workoutScreens } from './workouts';

const BY_ID = new Map<string, LayoutScreenDef>(
  [...sleepScreens, ...workoutScreens, ...goalScreens, ...dataScreens, ...strapScreens].map((def) => [
    def.id,
    def,
  ]),
);

/** The tier 2 screens: the app's layout and copy, with every action left to the app. */
export function LayoutOnlyScreens({
  screen,
  onBack,
}: {
  screen: PhoneScreenDef;
  onBack: (() => void) | null;
}) {
  const def = BY_ID.get(screen.id);
  const Body = def?.component;
  return (
    <TooltipProvider>
      {Body ? <Body onBack={onBack} /> : <InProgressScreen screen={screen} onBack={onBack} />}
    </TooltipProvider>
  );
}
