import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';

/** Day, Night, Sleep score, Recovery, Body, Stress, HRV and workout detail. */
export function DetailScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  return <InProgressScreen screen={screen} onBack={onBack} />;
}
