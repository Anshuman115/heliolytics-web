import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';
import { StrapScreen } from '../strap/strap-screen';
import { SyncDetailsScreen } from '../strap/sync-details';

/** Strap and Sync details. */
export function StrapScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  switch (screen.id) {
    case 'strap':
      return <StrapScreen onBack={onBack} />;
    case 'sync-details':
      return <SyncDetailsScreen onBack={onBack} />;
    default:
      return <InProgressScreen screen={screen} onBack={onBack} />;
  }
}
