import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';

/** Strap and Sync details. */
export function StrapScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  return <InProgressScreen screen={screen} onBack={onBack} />;
}
