import type { PhoneScreenDef } from '../screen-registry';
import { InProgressScreen } from '../screen-frame';
import { AllWorkoutsScreen } from '../trends/all-workouts';
import { TrendsScreen } from '../trends/trends-screen';
import { YourWeekScreen } from '../trends/your-week';

/** The Trends tab, Your week and All workouts. */
export function TrendsScreens({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  switch (screen.id) {
    case 'trends':
      return <TrendsScreen onBack={onBack} />;
    case 'your-week':
      return <YourWeekScreen onBack={onBack} />;
    case 'all-workouts':
      return <AllWorkoutsScreen onBack={onBack} />;
    default:
      return <InProgressScreen screen={screen} onBack={onBack} />;
  }
}
