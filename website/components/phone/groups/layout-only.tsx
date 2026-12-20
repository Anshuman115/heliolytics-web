import type { PhoneScreenDef } from '../screen-registry';
import { LayoutOnlyScreens as LayoutOnly } from '../layout-only';

/** The Tier 2 screens: layout only, with the installed-app note. */
export function LayoutOnlyScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  return <LayoutOnly screen={screen} onBack={onBack} />;
}
