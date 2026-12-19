import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';

/** All metrics and the sixteen health metric pages. */
export function MetricScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  return <InProgressScreen screen={screen} onBack={onBack} />;
}
