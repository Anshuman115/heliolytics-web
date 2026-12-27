import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@shared/components/ui/tooltip';
import type { ActivitySession, ContributorEffect, HealthDay, SleepSession, StrapRead } from '@shared/lib/health/types';
import { MovementList, WorkoutList } from './activity-lists';
import { ContributorsCard } from './contributors-card';
import { DailyRead } from './daily-read';
import { Loadable } from './loadable';
import { NightReadingsCard } from './night-readings-card';
import { SleepNight } from './sleep-night';

/** What a person reads: the markup's text, spaces collapsed. */
function read(element: ReactElement): string {
  return renderToStaticMarkup(<TooltipProvider>{element}</TooltipProvider>)
    .replace(/<!-- -->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const at = (clock: string) => Date.parse(`2026-12-20T${clock}:00+05:30`);

const night: SleepSession = {
  start: at('00:10'),
  end: at('07:30'),
  asleep: 432,
  deep: null,
  light: null,
  rem: null,
  wake: null,
  timeInBed: 440,
  efficiency: null,
  truncated: false,
  stages: [],
};

const day: HealthDay = {
  date: '2026-12-20',
  recorded: true,
  readiness: { status: 'scored', score: 78, band: 'good', verdict: 'Train', nightsScored: 28, strap: null, contributors: [] },
  steps: null,
  stress: null,
  pai: null,
  trainingLoad: null,
  workoutCalories: null,
  hrv: 62.4,
  restingHr: 51,
  respiration: null,
  spo2: { value: null, samples: null },
  skinTemperature: { value: null, deviation: null },
  sleep: { main: night, naps: [] },
  workouts: [],
  movement: [],
  heartRate: null,
  skinTemperatureSamples: null,
};

const contributor = (name: 'hrv' | 'sleeping_hr', delta: number | null, effect: ContributorEffect | null = null) => ({
  name,
  value: 50,
  delta,
  effect,
});

describe('daily read', () => {
  it('states each measurement against the usual value', () => {
    const contributors = [contributor('hrv', 4.2), contributor('sleeping_hr', -1.6)];
    const text = read(<DailyRead day={{ ...day, readiness: { ...day.readiness, contributors } }} />);
    expect(text).toContain('Readiness 78 of 100');
    expect(text).toContain(
      'HRV 62 ms, 4 above your usual. Resting heart rate 51 bpm, 2 below your usual. 7 h 12 min asleep.',
    );
  });

  it('leaves out what is missing and calls a zero difference the same', () => {
    const contributors = [contributor('hrv', 0.3)];
    const partial = { ...day, restingHr: null, sleep: { main: null, naps: [] }, readiness: { ...day.readiness, contributors } };
    const text = read(<DailyRead day={partial} />);
    expect(text).toContain('HRV 62 ms, same as your usual.');
    expect(text).not.toMatch(/Resting|asleep|null/);
  });
});

describe('contributors', () => {
  const strap: StrapRead = {
    parts: { hrv: 62, skinTemp: 9, restingHr: null, breathing: 100 },
    holdingBack: ['skinTemp'],
    sleepHrv: 54,
    sleepRhr: null,
  };

  it("shows the strap's own parts, and a missing one as missing", () => {
    const text = read(<ContributorsCard day={{ ...day, readiness: { ...day.readiness, strap } }} />);
    expect(text).toContain('HRV 62/100 Skin temperature 9/100 Resting HR n/a Breathing 100/100 Measured: Sleep HRV 54 ms');
    expect(text).not.toMatch(/RHR|null|NaN/);
  });

  it('says why there are no parts', () => {
    expect(read(<ContributorsCard day={day} />)).toContain('Your server sent no parts for this score.');
    const unscored = { ...day.readiness, status: 'no_data', score: null } as const;
    expect(read(<ContributorsCard day={{ ...day, readiness: unscored }} />)).toContain('No score for this day');
  });
});

describe('night readings', () => {
  it.each([
    ['helping', 'Better than usual'],
    ['normal', 'Your normal'],
    ['holdingBackALittle', 'A little off'],
    ['holdingBack', 'Off your normal'],
  ] as const)('writes %s as %s', (effect, word) => {
    const readiness = { ...day.readiness, contributors: [contributor('hrv', 1, effect)] };
    const text = read(<NightReadingsCard day={{ ...day, readiness }} />);
    expect(text).toContain(`HRV ${word} 50 ms`);
    // The other six have no data.
    expect(text.match(/n\/a/g)).toHaveLength(6);
  });

  it('claims no effect without one, and is absent without readings', () => {
    const readiness = { ...day.readiness, contributors: [contributor('hrv', null)] };
    expect(read(<NightReadingsCard day={{ ...day, readiness }} />)).not.toMatch(/Better than usual|Your normal|A little off|Off your normal/);
    expect(read(<NightReadingsCard day={day} />)).toBe('');
  });
});

describe('missing values', () => {
  const workout: ActivitySession = {
    id: 'w',
    title: 'Ride',
    start: at('18:00'),
    end: at('18:45'),
    minutes: 45,
    calories: null,
    steps: null,
    heartRate: { min: null, average: 120.4, max: null },
  };

  it('keeps a workout with unknown values, never as 0', () => {
    const text = read(<WorkoutList workouts={[workout]} date={day.date} />);
    expect(text).toContain('Ride 18:00 – 18:45');
    expect(text).toContain('Calories n/a Steps n/a');
    expect(text).toContain('Min n/a Avg 120 Max n/a');
    expect(text).not.toContain('null');
  });

  it('says in one phrase that no heart rate was recorded', () => {
    const text = read(<MovementList movement={[{ ...workout, heartRate: { min: null, average: null, max: null } }]} />);
    expect(text).toContain('Heart rate Not recorded');
  });

  it('shows a night without stages with its times and minutes', () => {
    const text = read(<SleepNight session={night} date={day.date} />);
    expect(text).toContain('00:10 – 07:30');
    expect(text).toContain('7 h 12 m');
    expect(text).toContain('No stages were recorded.');
    expect(text).not.toMatch(/null|% efficient/);
  });
});

/** The first element with a click handler in a rendered tree. */
function clickable(node: ReactNode): { onClick: () => void } | undefined {
  if (Array.isArray(node)) return node.map(clickable).find(Boolean);
  if (!node || typeof node !== 'object' || !('props' in node)) return undefined;
  const props = node.props as { onClick?: () => void; children?: ReactNode };
  return props.onClick ? { onClick: props.onClick } : clickable(props.children);
}

describe('load states', () => {
  const card = <p>Steps 4200</p>;

  it('holds a busy placeholder while loading', () => {
    const markup = renderToStaticMarkup(<Loadable state={{ status: 'loading' }}>{card}</Loadable>);
    expect(markup).toContain('aria-busy="true"');
    expect(markup).not.toContain('4200');
  });

  it('says it failed and retries from the button', () => {
    const retry = vi.fn();
    const state = { status: 'failed', retry } as const;
    expect(read(<Loadable state={state}>{card}</Loadable>)).toBe('This part could not be loaded. Try again');
    clickable(Loadable({ state, children: card }))!.onClick();
    expect(retry).toHaveBeenCalledOnce();
  });
});
