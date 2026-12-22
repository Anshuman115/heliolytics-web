import { Check, Moon, Sun, SunMoon } from 'lucide-react';
import { DotDigits, dotSizeForFont } from '@shared/components/dots/dot-digits';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { demoActions, useDemoState } from '@shared/lib/store';
import { InstalledNote, ScreenBody, ScreenHeader, ScreenScroll } from '../chrome';
import { DisabledReason } from './controls';
import { HubHero } from './settings-row';

const THEME_REASON = 'Theme works in the installed app. The website shows the dark theme.';

const THEME_OPTIONS = [
  { value: 'auto', label: 'Auto', icon: SunMoon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const;

/** The appearance choice card's preview numeral size. */
const PREVIEW_FONT = 58;

/** One large number-style choice: the preview, its radio and its word. */
function NumberChoice({
  value,
  label,
  dots,
}: {
  value: 'plain' | 'dots';
  label: string;
  dots: boolean;
}) {
  return (
    <ToggleGroupItem
      value={value}
      aria-label={dots ? 'Dots' : 'Plain'}
      className="group flex h-[126px] w-full min-w-0 flex-col justify-between rounded-chip border border-transparent bg-well px-2.5 pt-[18px] pb-3.5 data-[state=on]:border-ink data-[state=on]:bg-well data-[state=on]:text-ink hover:bg-well focus-visible:ring-2 focus-visible:ring-ac"
    >
      <span className="flex h-16 w-full items-center justify-center text-ink">
        {dots ? (
          <DotDigits value="78" dotSize={dotSizeForFont(PREVIEW_FONT)} label="78 in dot digits" className="size-auto" />
        ) : (
          <span
            className="font-bold tracking-num text-ink"
            style={{ fontSize: `var(--fs-num-${PREVIEW_FONT})`, lineHeight: 1 }}
          >
            78
          </span>
        )}
      </span>
      <span className="flex h-[18px] items-center justify-center gap-1.5">
        <span
          aria-hidden
          className="flex size-[18px] items-center justify-center rounded-pill border border-dl group-data-[state=on]:border-0 group-data-[state=on]:bg-ink"
        >
          <Check aria-hidden className="hidden size-[11px] text-bg group-data-[state=on]:block" />
        </span>
        <span className="text-body leading-[18px] font-medium text-ink">{label}</span>
      </span>
    </ToggleGroupItem>
  );
}

/** You & settings › Appearance: Number style works for the visit; Theme is disabled. */
export function AppearanceScreen({ onBack }: { onBack: (() => void) | null }) {
  const numberStyle = useDemoState((state) => state.numberStyle);
  const dots = numberStyle === 'dots';

  return (
    <ScreenBody>
      <ScreenHeader title="Appearance" onBack={onBack} />
      <ScreenScroll>
        <HubHero
          word={dots ? 'Dots' : 'Plain'}
          sub={dots ? 'Big numbers made of dots' : 'Regular digits in big numbers'}
          chip={{ label: 'numbers' }}
        />

        <section aria-label="Numbers" className="flex flex-col gap-3 rounded-card bg-card px-5 py-[18px]">
          <div className="flex items-center justify-between">
            <span className="text-caption leading-[14px] font-medium tracking-caps text-mut uppercase">Numbers</span>
            <span className="text-caption leading-[14px] font-medium text-mut">{dots ? 'Dots' : 'Plain'}</span>
          </div>
          <ToggleGroup
            type="single"
            value={numberStyle}
            aria-label="Number style"
            className="grid w-full grid-cols-2 gap-2.5"
            onValueChange={(value) => {
              if (value === 'plain' || value === 'dots') demoActions.setNumberStyle(value);
            }}
          >
            <NumberChoice value="plain" label="Plain" dots={false} />
            <NumberChoice value="dots" label="Dots" dots />
          </ToggleGroup>
          <p className="text-sm leading-[15px] text-mut">Big numbers only. Small text stays plain.</p>
        </section>

        <section aria-label="Theme" className="flex flex-col gap-3 rounded-card bg-card px-5 py-[18px]">
          <div className="flex items-center justify-between">
            <span className="text-caption leading-[14px] font-medium tracking-caps text-mut uppercase">Theme</span>
            <span className="text-caption leading-[14px] font-medium text-mut">Dark</span>
          </div>
          <DisabledReason id="theme" reason={THEME_REASON}>
            <ToggleGroup type="single" value="dark" disabled aria-label="Theme" className="flex w-full gap-2">
              {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                <ToggleGroupItem
                  key={value}
                  value={value}
                  className="group flex h-[76px] min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-button bg-well px-0 text-label font-bold text-mut hover:bg-well data-[state=on]:bg-ink data-[state=on]:text-bg disabled:cursor-not-allowed disabled:opacity-70 focus-visible:ring-2 focus-visible:ring-ac"
                >
                  <Icon aria-hidden className="size-[22px] text-acx group-data-[state=on]:text-ac" />
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </DisabledReason>
          <p className="text-sm leading-[15px] text-mut">Always dark. The website shows the dark theme.</p>
        </section>

        <p className="px-1 font-hand text-body leading-[17px] text-mut">number style lasts for this visit</p>

        <InstalledNote sentence="Saving the theme happens in the installed app." />
      </ScreenScroll>
    </ScreenBody>
  );
}
