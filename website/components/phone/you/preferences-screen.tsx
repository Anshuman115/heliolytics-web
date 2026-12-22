import { Palette, SlidersHorizontal, UserRound } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { demoActions } from '@shared/lib/store';
import { ScreenBody, ScreenHeader, ScreenScroll } from '../chrome';
import { DisabledReason, SEGMENT_ITEM, SEGMENT_TRACK } from './controls';
import { HubHero, SettingsRow } from './settings-row';

type ChoiceGroupProps = {
  id: string;
  caption: string;
  value: string;
  options: readonly string[];
  selected: string;
  reason: string;
};

/** One choice group: the caps caption with its value, then the disabled segments. */
function ChoiceGroup({ id, caption, value, options, selected, reason }: ChoiceGroupProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-caption leading-[14px] font-medium tracking-caps text-mut uppercase">{caption}</span>
        <span className="text-caption leading-[14px] font-medium text-mut">{value}</span>
      </div>
      <DisabledReason id={id} reason={reason}>
        <ToggleGroup type="single" value={selected} disabled aria-label={caption} className={SEGMENT_TRACK}>
          {options.map((option) => (
            <ToggleGroupItem key={option} value={option} className={SEGMENT_ITEM}>
              {option}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </DisabledReason>
    </div>
  );
}

/** You & settings › Preferences: units, clock and week start, shown disabled with the installed-app note. */
export function PreferencesScreen({ onBack }: { onBack: (() => void) | null }) {
  const push = (id: string) => demoActions.phonePush({ id });

  return (
    <ScreenBody>
      <ScreenHeader title="Preferences" onBack={onBack} />
      <ScreenScroll>
        <HubHero word="Metric" sub="Units, clock and week start work in the installed app" chip={{ label: 'cm · kg · km' }} />

        <div className="flex flex-col gap-3.5 rounded-card bg-card px-5 py-[18px]">
          <ChoiceGroup
            id="units"
            caption="Units"
            value="cm · kg · km"
            options={['Metric', 'Imperial']}
            selected="Metric"
            reason="Units work in the installed app. The replica shows metric."
          />
          <ChoiceGroup
            id="clock"
            caption="Time"
            value="24-hour clock"
            options={['24 h', '12 h']}
            selected="24 h"
            reason="The clock format works in the installed app. The replica shows a 24-hour clock."
          />
          <ChoiceGroup
            id="week"
            caption="Week starts"
            value="Monday"
            options={['Mon', 'Sun', 'Sat']}
            selected="Mon"
            reason="The week start works in the installed app. The replica starts weeks on Monday."
          />
        </div>

        <div className="flex flex-col rounded-card bg-card px-4">
          <SettingsRow
            icon={Palette}
            label="Appearance"
            value="Plain numbers · Dark"
            first
            onPress={() => push('appearance')}
          />
          <SettingsRow
            icon={UserRound}
            label="Profile extras"
            value="Activity level · sleep need"
            onPress={() => push('profile-extras')}
          />
        </div>

        <div className="flex items-start gap-2.5 rounded-card bg-card px-3.5 py-3">
          <SlidersHorizontal aria-hidden className="mt-0.5 size-4 shrink-0 text-acx" />
          <p className="text-sm leading-[15px] text-mut">
            These choices work in the installed app. The replica keeps the installed app&apos;s defaults.
          </p>
        </div>
      </ScreenScroll>
    </ScreenBody>
  );
}
