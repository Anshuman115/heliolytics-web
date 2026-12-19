import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';

/** The Trends tab, Your week and All workouts. */
export function TrendsScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  return <InProgressScreen screen={screen} onBack={onBack} />;
}
