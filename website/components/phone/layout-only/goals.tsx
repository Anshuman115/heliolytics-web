'use client';

import { Award, ChevronRight, Flame, Medal, Target, Trophy } from 'lucide-react';

import {
  Caption,
  Card,
  Dot,
  Hero,
  LayoutScreen,
  Meter,
  Pill,
  Row,
  ScreenButton,
  SectionHead,
  Stat,
  type LayoutScreenDef,
} from './parts';

type Props = { onBack: (() => void) | null };

const GOALS = [
  ['Steps', '10,000', 'suggested 8,500'],
  ['Sleep', '8h 00m', 'suggested 7h 50m'],
  ['Active hours', '12', 'of 24'],
  ['Workouts', '4', 'a week'],
  ['Calories', '500', 'active kcal'],
] as const;

const BESTS = [
  ['Fastest 1 km', '4:58', '12 Nov'],
  ['Fastest 5 km', '24:18', '08 Nov'],
  ['Longest run', '12.4 km', '02 Nov'],
  ['Heaviest lift', '80 kg', '28 Oct'],
  ['Most steps', '18,420', '21 Oct'],
] as const;

const BADGE_GROUPS = [
  { icon: Award, title: 'Firsts', earned: '6 of 12', badges: [['First run', true], ['First 5 km', true], ['First 10 km', true], ['First ride', true], ['First lift', true], ['First swim', false]] },
  { icon: Target, title: 'Milestones', earned: '3 of 8', badges: [['10 workouts', true], ['50 workouts', true], ['100 km', true], ['500 km', false], ['10,000 steps', false], ['20,000 steps', false]] },
  { icon: Flame, title: 'Streaks', earned: '0 of 4', badges: [['7 days', false], ['30 days', false], ['4 weeks', false], ['12 weeks', false]] },
] as const;

function Goals({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Goals"
      onBack={onBack}
      footer={
        <div className="flex gap-2">
          <ScreenButton label="Cancel" kind="secondary" />
          <ScreenButton label="Save" />
        </div>
      }
    >
      <Caption className="px-1">Goals</Caption>
      <Card>
        {GOALS.map(([label, value, sub], index) => (
          <Row
            key={label}
            label={label}
            value={value}
            sub={sub}
            divider={index > 0}
          />
        ))}
      </Card>
      <p className="px-1 text-label text-mut">Suggested from your last 30 days</p>
    </LayoutScreen>
  );
}

function GoalsAndBests({ onBack }: Props) {
  return (
    <LayoutScreen title="Goals and bests" onBack={onBack}>
      <Hero word="3" chip="of 4 workouts" sub="1 to go this week" numeric fontSize={96} />

      <Card>
        <div className="flex items-center justify-between">
          <Caption>This week</Caption>
          <span className="text-caption text-mut">M–S</span>
        </div>
        <div className="flex justify-between px-1">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
            <span key={index} className="flex flex-col items-center gap-1">
              <Dot filled={index < 3} />
              <span className="text-caption text-mut">{day}</span>
            </span>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <Stat value="12" label="Weeks in a row · best 14" />
        <Stat value="5 of 6" label="Personal bests set" />
      </div>

      <SectionHead>Personal bests</SectionHead>
      <Card>
        {BESTS.map(([label, value, day], index) => (
          <Row key={label} label={label} sub={day} value={value} divider={index > 0} />
        ))}
      </Card>

      <Card>
        <div className="flex items-center gap-2.5">
          <Medal aria-hidden className="size-4 text-acx" />
          <div className="min-w-0 flex-1">
            <Caption>Next badge</Caption>
            <p className="text-body-lg font-bold text-ink">50 workouts</p>
          </div>
          <span className="text-label font-bold text-ink">42 of 50 done</span>
        </div>
        <Meter value={84} />
      </Card>

      <Card>
        <Row icon={Trophy} label="Badges" value="9 of 24 earned" chevron />
        <Row icon={Target} label="Goals" divider chevron />
        <Row icon={Award} label="Last week" divider chevron />
      </Card>
    </LayoutScreen>
  );
}

function Badges({ onBack }: Props) {
  return (
    <LayoutScreen title="Badges" onBack={onBack}>
      <Hero word="9" chip="of 24 earned" sub="3 groups · 9 earned so far" numeric fontSize={96} />

      {BADGE_GROUPS.map((group) => (
        <Card key={group.title}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <group.icon aria-hidden className="size-4 text-acx" />
              <Caption>{group.title}</Caption>
            </div>
            <span className="text-caption text-mut">{group.earned}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {group.badges.map(([name, earned]) => (
              <Pill key={name} className={earned ? undefined : 'text-mut'}>
                {name}
              </Pill>
            ))}
          </div>
        </Card>
      ))}

      <div className="flex items-center justify-between rounded-tile bg-card px-3.5 py-2.5">
        <span className="text-body-lg font-bold text-ink">All badges</span>
        <ChevronRight aria-hidden className="size-4 text-dim" />
      </div>
    </LayoutScreen>
  );
}

export const goalScreens: LayoutScreenDef[] = [
  { id: 'goals', component: Goals },
  { id: 'goals-bests', component: GoalsAndBests },
  { id: 'goals-badges', component: Badges },
];
