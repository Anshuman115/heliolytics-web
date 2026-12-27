'use client';

import {
  Dumbbell,
  Ellipsis,
  Flower2,
  Footprints,
  HeartPulse,
  MapPin,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Shapes,
  Square,
  Trophy,
  Vibrate,
} from 'lucide-react';

import { Button } from '@shared/components/ui/button';
import { demoActions } from '@/lib/store';

import {
  Caption,
  Card,
  Field,
  Hero,
  Hint,
  IconAction,
  LayoutScreen,
  Pill,
  Row,
  ScreenButton,
  Stat,
  SwitchRow,
  Tile,
  type LayoutScreenDef,
} from './parts';

type Props = { onBack: (() => void) | null };

const FAMILIES = [
  { icon: Footprints, name: 'Distance', count: 10, sub: 'GPS routes except for Swim' },
  { icon: HeartPulse, name: 'Indoor cardio', count: 12, sub: 'Time, heart rate and calories' },
  { icon: Dumbbell, name: 'Strength and HIIT', count: 8, sub: 'Time, heart rate and calories' },
  { icon: Flower2, name: 'Mind and body', count: 4, sub: 'Time and heart rate' },
  { icon: Trophy, name: 'Games', count: 9, sub: 'Time, heart rate and effort' },
  { icon: Shapes, name: 'Other', count: 2, sub: 'Time and heart rate' },
] as const;

function SportChooser({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Choose a sport"
      onBack={onBack}
      action={
        <span className="mr-1 flex shrink-0 items-center gap-1.5 text-label font-medium text-ink">
          <span className="size-2 rounded-full bg-ink" aria-hidden />
          Strap ready
        </span>
      }
      footer={
        <ScreenButton
          label="Start running"
          icon={Play}
          onPress={() => demoActions.phonePush({ id: 'workout-ready' })}
        />
      }
    >
      <Field label="Search" value="" hint="Search all sports" />

      <Card>
        <div className="flex items-center justify-between px-1">
          <Caption>Your usual</Caption>
          <Caption>opens on last settings</Caption>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-ac">
            <Footprints aria-hidden className="size-5 text-onac" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-hand font-bold text-ink">Run</p>
            <p className="truncate text-label text-mut">5.2 km in 32:10</p>
          </div>
          <span className="text-label font-bold text-mut">Open</span>
        </div>
      </Card>

      <div className="flex flex-col gap-1.5 px-1">
        <Caption>Recent</Caption>
        <div className="flex gap-2">
          <Pill>Run</Pill>
          <Pill>Ride</Pill>
          <Pill>Strength</Pill>
        </div>
      </div>

      <Caption className="px-1">All sports</Caption>
      <div className="grid grid-cols-2 gap-2">
        {FAMILIES.map((family) => (
          <div key={family.name} className="flex flex-col gap-1 rounded-chip bg-card px-3 py-2.5">
            <div className="flex items-center justify-between">
              <family.icon aria-hidden className="size-4 text-acx" />
              <span className="text-sm font-medium text-mut">{family.count}</span>
            </div>
            <p className="text-body font-bold leading-tight text-ink">{family.name}</p>
            <p className="text-caption leading-tight text-mut">{family.sub}</p>
          </div>
        ))}
      </div>
    </LayoutScreen>
  );
}

function Ready({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Get ready"
      onBack={onBack}
      action={
        <span className="mr-1 flex shrink-0 items-center gap-1 text-label font-medium text-ink">
          <Footprints aria-hidden className="size-3.5 text-acx" />
          Run
        </span>
      }
      footer={
        <ScreenButton
          label="Start run"
          icon={Play}
          onPress={() => demoActions.phonePush({ id: 'workout-live' })}
        />
      }
    >
      <Card>
        <div className="flex items-center justify-between">
          <Caption>Time</Caption>
          <span className="text-caption text-mut">counts up</span>
        </div>
        <Hero word="Just run" fontSize={54} sub="Ends when you stop it" />
      </Card>

      <Caption>Last time</Caption>
      <div className="grid grid-cols-3 gap-2">
        <Stat value="32:10" label="Time" />
        <Stat value="5.2 km" label="Distance" />
        <Stat value="6:11" label="Avg pace" />
        <Stat value="148" label="Avg bpm" />
        <Stat value="176" label="Peak bpm" />
        <Stat value="335" label="Active kcal" />
      </div>

      <Card>
        <SwitchRow icon={MapPin} label="Outdoor" sub="Route from your phone's GPS" checked />
        <Row icon={Vibrate} label="Buzz above" value="160 bpm" divider />
      </Card>
    </LayoutScreen>
  );
}

function LiveWorkout({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Live workout"
      onBack={onBack}
      action={<Pill tone="accent">REC</Pill>}
      footer={
        <div className="grid grid-cols-3 items-end justify-items-center text-caption text-mut">
          <Hint className="col-start-2 flex-col items-center gap-1">
            <Button disabled size="icon-lg" aria-label="Pause" className="size-16 rounded-full bg-ac text-onac">
              <Pause aria-hidden className="size-6" />
            </Button>
            Pause
          </Hint>
          <button
            type="button"
            data-phone-entry=""
            onClick={() => demoActions.phonePush({ id: 'workout-summary' })}
            className="flex flex-col items-center gap-1 rounded-xl focus-visible:ring-2 focus-visible:ring-ac"
          >
            <span className="grid size-14 place-items-center rounded-full bg-ink text-bg">
              <Square aria-hidden className="size-5" />
            </span>
            Stop
          </button>
        </div>
      }
    >
      <Card>
        <div className="flex items-center justify-between">
          <Caption>Pace now</Caption>
          <Pill>152 · Z4</Pill>
        </div>
        <div className="flex items-end gap-1.5">
          <Hero word="5:42" fontSize={84} numeric />
          <span className="pb-2 text-label font-bold text-mut">/km</span>
        </div>
        <Caption>Avg 5:41 /km</Caption>
      </Card>
      <Card>
        <Row label="Distance" value="4.32 km" />
      </Card>
      <div className="grid grid-cols-3 gap-2">
        <Stat value="24:36" label="Time" />
        <Stat value="148" label="Avg HR" />
        <Stat value="238" label="kcal" />
      </div>
      <Card>
        <Row icon={MapPin} label="Route" sub="GPS from your phone" />
      </Card>
    </LayoutScreen>
  );
}

function WorkoutSummary({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Workout summary"
      onBack={onBack}
      action={
        <div className="flex">
          <IconAction icon={Pencil} label="Edit workout" />
          <IconAction icon={Ellipsis} label="More" />
        </div>
      }
      footer={<ScreenButton label="Done" />}
    >
      <div className="flex items-center gap-3 px-1">
        <Tile icon={Footprints} />
        <div className="min-w-0">
          <p className="truncate text-value font-bold text-ink">Run</p>
          <p className="truncate text-caption text-mut">Today · 06:12 to 06:54</p>
        </div>
      </div>

      <Card>
        <div className="flex items-end justify-between">
          <div>
            <Caption>Distance</Caption>
            <div className="flex items-end gap-1">
              <Hero word="5.0" fontSize={72} numeric />
              <span className="pb-2 text-label font-bold text-mut">km</span>
            </div>
          </div>
          <div className="text-right">
            <Caption>Duration</Caption>
            <p className="text-h2 font-bold text-ink">42:18</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <Stat value="148" label="Avg HR" />
        <Stat value="172" label="Peak" />
        <Stat value="380" label="Kcal" />
        <Stat value="8:28" label="Pace" />
      </div>

      <Card>
        <Caption>Splits · per km</Caption>
        <Row label="1 km" value="8:31" />
        <Row label="2 km" value="8:24" divider />
        <Row label="3 km · Fastest" value="8:19" divider />
        <Row label="4 km" value="8:29" divider />
        <Row label="5 km" value="8:35" divider />
      </Card>
    </LayoutScreen>
  );
}

function EditWorkout({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Edit workout"
      onBack={onBack}
      footer={
        <div className="flex gap-2">
          <ScreenButton label="Cancel" kind="secondary" />
          <ScreenButton label="Save" />
        </div>
      }
    >
      <Caption className="px-1">Trim start and end</Caption>
      <p className="px-1 text-h3 font-bold text-ink">Trim workout</p>

      <Card>
        <div className="flex justify-between">
          <div>
            <Caption>Recorded</Caption>
            <p className="text-h3 font-bold text-ink">42:18</p>
          </div>
          <div className="text-right">
            <Caption>Keeps</Caption>
            <p className="text-h3 font-bold text-ink">38:04</p>
          </div>
        </div>
        <div className="relative h-14 rounded-tile bg-well">
          <div className="absolute inset-x-5 top-6 h-2 rounded-pill bg-dg" />
          <div className="absolute top-4 left-5 h-6 w-1.5 rounded-bar-lg bg-ink" />
          <div className="absolute top-4 right-5 h-6 w-1.5 rounded-bar-lg bg-ink" />
        </div>
        <div className="flex justify-between text-caption text-mut">
          <span>06:12</span>
          <span>06:54</span>
        </div>
        <p className="text-sm text-mut">Drag the handles. Nothing recorded is deleted.</p>
      </Card>

      <p className="px-1 text-label text-mut">Keeps 06:16–06:54 · Mon 20 Dec</p>
    </LayoutScreen>
  );
}

const ZONES = [
  ['Zone 1', 'Easy', '94–112', 'bg-dl'],
  ['Zone 2', 'Aerobic', '113–131', 'bg-dim'],
  ['Zone 3', 'Tempo', '132–150', 'bg-mut'],
  ['Zone 4', 'Threshold', '151–168', 'bg-dg'],
  ['Zone 5', 'Max', '169+', 'bg-ac'],
] as const;

function HeartZones({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Heart zones"
      onBack={onBack}
      footer={<ScreenButton label="Back to usual zones" icon={RefreshCw} kind="secondary" />}
    >
      <Card>
        <Caption>Max heart rate</Caption>
        <div className="flex items-end gap-1">
          <Hero word="188" fontSize={96} numeric />
          <span className="pb-3 text-sm text-mut">bpm</span>
        </div>
        <div className="flex gap-2">
          <Pill tone="accent">From your age</Pill>
        </div>
        <div className="flex gap-2">
          <Pill>Set max</Pill>
          <Pill>Learn it again</Pill>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Zones</Caption>
          <span className="text-xs text-mut">Tap to move edges</span>
        </div>
        <div className="flex h-3.5 overflow-hidden rounded-pill" aria-hidden>
          <span className="flex-1 bg-dl" />
          <span className="flex-1 bg-dim" />
          <span className="flex-1 bg-mut" />
          <span className="flex-1 bg-dg" />
          <span className="flex-1 bg-ac" />
        </div>
        {ZONES.map(([zone, name, range, color], index) => (
          <div
            key={zone}
            className={index > 0 ? 'flex items-center gap-2.5 border-t border-line py-2' : 'flex items-center gap-2.5 py-2'}
          >
            <span className={`h-8 w-1.5 shrink-0 rounded-bar-lg ${color}`} aria-hidden />
            <div className="min-w-0 flex-1">
              <Caption>{zone}</Caption>
              <p className="text-body-lg font-bold text-ink">{name}</p>
            </div>
            <span className="text-title-sm font-bold text-ink">{range}</span>
            <span className="text-xs text-mut">bpm</span>
          </div>
        ))}
      </Card>

      <p className="px-1 text-sm text-mut">Same for every sport. Load uses them.</p>
    </LayoutScreen>
  );
}

export const workoutScreens: LayoutScreenDef[] = [
  { id: 'workout-sport', component: SportChooser },
  { id: 'workout-ready', component: Ready },
  { id: 'workout-live', component: LiveWorkout },
  { id: 'workout-summary', component: WorkoutSummary },
  { id: 'edit-workout', component: EditWorkout },
  { id: 'hr-zones', component: HeartZones },
];
