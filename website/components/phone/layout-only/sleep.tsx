'use client';

import {
  AlarmClock,
  AudioWaveform,
  BellOff,
  Moon,
  RefreshCw,
  Smartphone,
  Sunset,
  Trash2,
  Vibrate,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { demoActions } from '@/lib/store';

import {
  Card,
  Caption,
  Dots,
  Hero,
  Hint,
  IconAction,
  LayoutScreen,
  Pill,
  QuietSwitch,
  Row,
  SectionHead,
  ScreenButton,
  Segments,
  SwitchRow,
  type LayoutScreenDef,
} from './parts';

type Props = { onBack: (() => void) | null };

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

function SleepPlan({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Sleep plan"
      onBack={onBack}
      footer={<ScreenButton label="Edit plan" icon={RefreshCw} kind="secondary" />}
    >
      <Hero word="7h 45m" chip="goal" sub="Tonight · wake 06:45" numeric fontSize={72} />

      <Card>
        <Row label="Need" value="7h 45m" chevron />
        <Row label="Wake" value="06:45" chevron divider />
        <Row label="Lights out" value="23:00" divider />
      </Card>

      <Card>
        <Caption>This week</Caption>
        <Row label="Weekdays" value="06:45" />
        <Row label="Weekend" value="07:30" divider />
      </Card>

      <SectionHead right={<span className="text-caption text-mut">7 of 7</span>}>Last 7 nights</SectionHead>
      <div className="px-1">
        <Dots filled={7} total={7} />
      </div>

      <Card>
        <Row
          icon={AlarmClock}
          label="Wake buzz"
          value="On"
          onPress={() => demoActions.phonePush({ id: 'sleep-wake-buzz' })}
        />
        <Row
          icon={Sunset}
          label="Wind-down"
          value="22:15 · On"
          divider
          onPress={() => demoActions.phonePush({ id: 'wind-down' })}
        />
      </Card>
    </LayoutScreen>
  );
}

function WakeBuzz({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Wake buzz"
      onBack={onBack}
      action={<IconAction icon={Trash2} label="Remove alarm" />}
    >
      <Hero word="06:45" chip="weekdays" sub="Tap the strap to stop it" numeric fontSize={96} />

      <Card>
        <SwitchRow icon={Vibrate} label="Wake buzz" sub="On the strap" checked />
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Repeat</Caption>
          <span className="text-label font-bold text-ink">Weekdays</span>
        </div>
        <div className="flex justify-between">
          {DAY_LETTERS.map((letter, index) => (
            <span
              key={index}
              className={
                index < 5
                  ? 'flex size-8 items-center justify-center rounded-full bg-ac text-body font-bold text-onac'
                  : 'flex size-8 items-center justify-center rounded-full bg-well text-body font-bold text-mut'
              }
            >
              {letter}
            </span>
          ))}
        </div>
        <Row icon={AlarmClock} label="Time" value="06:45" chevron />
        <Row
          icon={AudioWaveform}
          label="Pattern"
          divider
          chevron
          trailing={
            <span className="flex items-center gap-2">
              <span className="flex items-end gap-0.5" aria-hidden>
                <span className="h-3.5 w-2 rounded-xs bg-ac" />
                <span className="h-3.5 w-1.5 rounded-xs bg-well" />
                <span className="h-3.5 w-3 rounded-xs bg-ac" />
              </span>
              <span className="text-label font-bold text-ink">Rise</span>
            </span>
          }
        />
        <div className="border-t border-line">
          <Row
            icon={Vibrate}
            label="Follow plan"
            trailing={<QuietSwitch checked label="Follow plan" />}
          />
        </div>
      </Card>
    </LayoutScreen>
  );
}

function SleepGoal({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Sleep goal"
      onBack={onBack}
      footer={
        <div className="flex gap-2">
          <ScreenButton label="Cancel" kind="secondary" />
          <ScreenButton label="Save" />
        </div>
      }
    >
      <Hero word="8h" chip="from your age" sub="Goal ring and goal met use it." fontSize={72} />

      <Card>
        <Row label="Profile" chevron />
        <Row label="Age" value="34 years · 7–9 h" divider />
        <Row label="Default" value="Not set" divider chevron />
      </Card>

      <p className="px-1 text-label text-mut">Set need in Profile to override.</p>
    </LayoutScreen>
  );
}

function WindDown({ onBack }: Props) {
  return (
    <LayoutScreen title="Wind-down reminder" onBack={onBack}>
      <Hero word="45" chip="on" sub="Phone and strap buzz at 22:15" numeric fontSize={96} />

      <Card>
        <SwitchRow icon={BellOff} label="Wind-down reminder" sub="Tonight at 22:15" checked />
      </Card>

      <Card>
        <Row
          icon={Smartphone}
          label="Phone"
          trailing={<QuietSwitch checked label="Phone buzz" />}
        />
        <div className="border-t border-line">
          <Row icon={Vibrate} label="Strap" trailing={<QuietSwitch checked label="Strap buzz" />} />
        </div>
        <div className="border-t border-line">
          <Row
            icon={AudioWaveform}
            label="Pattern"
            value="Two buzzes"
            chevron
          />
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Before bed</Caption>
          <span className="text-label text-mut">lights out 23:00</span>
        </div>
        <Segments items={['15 min', '30 min', '45 min', '60 min']} value="45 min" label="Lead time" />
      </Card>

      <div className="flex items-start justify-between px-2">
        <div className="flex flex-col gap-0.5">
          <span className="size-3 rounded-full bg-ac" aria-hidden />
          <span className="text-body-lg font-bold text-ink">22:15</span>
          <span className="text-caption text-mut">reminder</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="size-3 rounded-full bg-dg" aria-hidden />
          <span className="text-body-lg font-bold text-ink">23:00</span>
          <span className="text-caption text-mut">lights out</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="size-3 rounded-full border-2 border-df" aria-hidden />
          <span className="text-body-lg font-bold text-ink">06:45</span>
          <span className="text-caption text-mut">wake</span>
        </div>
      </div>
    </LayoutScreen>
  );
}

function MorningSummary({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Morning summary"
      onBack={onBack}
      footer={<ScreenButton label="Open night" icon={Moon} kind="secondary" />}
    >
      <Hero word="7h 46m" chip="plan hit" sub="Need 8h 00m" numeric fontSize={84} />

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Sat 20 Dec</Caption>
          <div className="flex gap-4">
            <Caption>Plan</Caption>
            <Caption>Night</Caption>
          </div>
        </div>
        <Row label="Bed" value="23:02" sub="plan 22:58" trailing={<Pill>+4m</Pill>} />
        <Row label="Wake" value="06:48" sub="plan 06:45" divider trailing={<Pill>+3m</Pill>} />
        <Row
          label="Slept"
          value="7h 46m"
          sub="plan 8h 00m"
          divider
          trailing={<Pill tone="accent">−14m</Pill>}
        />
      </Card>

      <Card>
        <div className="flex items-center gap-2.5">
          <Vibrate aria-hidden className="size-4 text-acx" />
          <span className="text-body-lg font-bold text-ink">Buzz set · 06:45</span>
        </div>
        <p className="text-label text-mut">Alarm stays set.</p>
      </Card>

      <div className="flex items-center justify-between px-1">
        <span className="text-label text-mut">Last 7 nights</span>
        <Dots filled={6} total={7} ring={6} />
      </div>
    </LayoutScreen>
  );
}

function Step({
  caption,
  value,
}: {
  caption: string;
  value: string;
}) {
  return (
    <div className="flex flex-1 flex-col gap-1 rounded-button bg-well px-3 py-2.5">
      <Caption>{caption}</Caption>
      <div className="flex items-center justify-between">
        <span className="text-h3 font-bold text-ink">{value}</span>
        <span className="flex gap-1.5">
          <Hint className="rounded-full">
            <Button disabled size="icon-sm" aria-label={`Earlier ${caption}`} className="rounded-full bg-card text-ink">
              −
            </Button>
          </Hint>
          <Hint className="rounded-full">
            <Button disabled size="icon-sm" aria-label={`Later ${caption}`} className="rounded-full bg-card text-ink">
              +
            </Button>
          </Hint>
        </span>
      </div>
    </div>
  );
}

function SleepTimes({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Sleep times"
      onBack={onBack}
      footer={
        <div className="flex flex-col gap-2">
          <ScreenButton label="Use the strap's times" icon={RefreshCw} kind="secondary" />
          <div className="flex gap-2">
            <ScreenButton label="Cancel" kind="secondary" />
            <ScreenButton label="Save" />
          </div>
        </div>
      }
    >
      <Hero word="7h 46m" chip="edited" sub="22:58 → 06:44 in bed" numeric fontSize={72} />

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Drag the ends</Caption>
          <Caption>Sat 20 Dec</Caption>
        </div>
        <div className="relative h-16 rounded-tile bg-well">
          <div className="absolute inset-x-3 top-6 h-2 rounded-pill bg-dl" />
          <div className="absolute top-4 left-3 h-6 w-1.5 rounded-bar-lg bg-ink" />
          <div className="absolute top-4 right-3 h-6 w-1.5 rounded-bar-lg bg-ink" />
        </div>
        <div className="flex justify-between text-caption text-mut">
          <span>00:00</span>
          <span>03:00</span>
          <span>06:00</span>
        </div>
        <p className="text-sm text-mut">Heart rate falls when you sleep.</p>
      </Card>

      <div className="flex gap-2">
        <Step caption="Bed" value="22:58" />
        <Step caption="Up" value="06:44" />
      </div>
    </LayoutScreen>
  );
}

function DeleteSleep({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Delete sleep"
      onBack={onBack}
      footer={
        <div className="flex gap-2">
          <ScreenButton label="Keep it" kind="secondary" />
          <ScreenButton
            label="Delete"
            icon={Trash2}
            onPress={() => demoActions.phonePush({ id: 'sleep-deleted' })}
          />
        </div>
      }
    >
      <Caption>Delete sleep</Caption>
      <p className="px-1 text-h3 font-bold text-ink">Delete last night&apos;s sleep?</p>

      <Card>
        <Row label="Leaves totals and scores" />
        <Row label="Heart rate stays" divider />
        <Row label="Restore for 7 days" divider />
      </Card>

      <p className="px-1 text-label text-mut">Mon 20 Dec · 23:02–06:48 · 7h 46m</p>
    </LayoutScreen>
  );
}

function DeletedSleep({ onBack }: Props) {
  return (
    <LayoutScreen title="Deleted sleep" onBack={onBack}>
      <Hero word="2" chip="to restore" sub="Back within 7 days" numeric fontSize={96} />

      <Card>
        <Row
          label="Fri 19 Dec"
          sub="23:04 → 06:51 · 7h 47m"
          trailing={<Pill>Restore · 6 d left</Pill>}
        />
        <Row
          label="Thu 18 Dec"
          sub="23:12 → 06:40 · 7h 28m"
          divider
          trailing={<Pill>Restore · 5 d left</Pill>}
        />
      </Card>

      <p className="px-1 text-sm text-mut">Deleted sleep waits here 7 days.</p>
    </LayoutScreen>
  );
}

export const sleepScreens: LayoutScreenDef[] = [
  { id: 'sleep-plan', component: SleepPlan },
  { id: 'sleep-wake-buzz', component: WakeBuzz },
  { id: 'sleep-goal', component: SleepGoal },
  { id: 'wind-down', component: WindDown },
  { id: 'sleep-morning', component: MorningSummary },
  { id: 'sleep-adjust', component: SleepTimes },
  { id: 'sleep-delete', component: DeleteSleep },
  { id: 'sleep-deleted', component: DeletedSleep },
];
