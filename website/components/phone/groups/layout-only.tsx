import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';

/** The Tier 2 screens: layout only, with the installed-app note. */
export function LayoutOnlyScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  return <InProgressScreen screen={screen} onBack={onBack} />;
}
