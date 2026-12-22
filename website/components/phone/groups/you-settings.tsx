import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';
import { AboutScreen } from '../you/about-screen';
import { AppearanceScreen } from '../you/appearance-screen';
import { HelpScreen } from '../you/help-screen';
import { PreferencesScreen } from '../you/preferences-screen';
import { SettingsScreen } from '../you/settings-screen';
import { YouScreen } from '../you/you-screen';

/** The You tab, Settings, Preferences, Appearance, Help and About. */
export function YouScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  switch (screen.id) {
    case 'you':
      return <YouScreen onBack={onBack} />;
    case 'settings':
      return <SettingsScreen onBack={onBack} />;
    case 'preferences':
      return <PreferencesScreen onBack={onBack} />;
    case 'appearance':
      return <AppearanceScreen onBack={onBack} />;
    case 'help':
      return <HelpScreen onBack={onBack} />;
    case 'about':
      return <AboutScreen onBack={onBack} />;
    default:
      return <InProgressScreen screen={screen} onBack={onBack} />;
  }
}
