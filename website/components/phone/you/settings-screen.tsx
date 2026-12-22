import { Check, Database, HeartPulse, Info, LifeBuoy, SlidersHorizontal } from 'lucide-react';
import { demoActions } from '@shared/lib/store';
import { ScreenBody, ScreenHeader } from '../chrome';
import { HubHero, SettingsRow } from './settings-row';

type HubRow = {
  id: string;
  label: string;
  value?: string;
  icon: typeof SlidersHorizontal;
};

/**
 * The settings areas in the app's order. A new area, such as an AI or MCP
 * settings screen, is one more entry here.
 */
const AREAS: readonly HubRow[] = [
  { id: 'preferences', label: 'Preferences', value: 'Metric · 24 h · Mon', icon: SlidersHorizontal },
  { id: 'hr-zones', label: 'Heart-rate zones', icon: HeartPulse },
  { id: 'backup', label: 'Data', value: 'Backup runs in the installed app', icon: Database },
  { id: 'data-dump', label: 'Data dump', value: 'Private strap copy · phone only', icon: Database },
  { id: 'help', label: 'Help', value: 'Read the dots · FAQ', icon: LifeBuoy },
  { id: 'about', label: 'About', value: 'v1.0.2', icon: Info },
];

/** The Settings hub: the app's areas, each opening its own screen. */
export function SettingsScreen({ onBack }: { onBack: (() => void) | null }) {
  const push = (id: string) => demoActions.phonePush({ id });

  return (
    <ScreenBody>
      <ScreenHeader title="Settings" onBack={onBack} />
      <HubHero word="All set" sub="Six areas, all in sync" chip={{ label: 'live', icon: Check }} />
      <div className="flex flex-col rounded-card bg-card px-4">
        {AREAS.map((area, index) => (
          <SettingsRow
            key={area.id}
            icon={area.icon}
            label={area.label}
            value={area.value}
            first={index === 0}
            onPress={() => push(area.id)}
          />
        ))}
      </div>
      <p className="mt-auto font-hand text-body leading-[17px] text-mut">all set</p>
    </ScreenBody>
  );
}
