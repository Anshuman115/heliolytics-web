/**
 * Habit Age: the week's age estimate, the pace of aging and the six habits
 * behind it.
 *
 * The dataset stores neither an age estimate nor the user's profile, so the
 * demo person is a fixed 34 years old and the estimate is built from the seven
 * days ending on the selected day: sleep, steps, resting heart rate,
 * regularity and VO2 max. `weekStart` is the app's display week (Monday), so
 * moving the anchor shifts dates without changing the measured inputs. The
 * estimate needs 30 worn days, as the app's building state does; a strap-off
 * day has no reading at all.
 */

import { sleepScoreView } from '../day';
import { nightVitalsView } from '@shared/lib/views/day/night-vitals';
import { addDays } from '@shared/lib/demo/dates';
import type { DemoDataset, DemoDay } from '@shared/lib/demo/types';
import type { ViewResult } from '@shared/lib/views/types';
import {
  clamp,
  dayIndexOf,
  hasWear,
  isStrapOff,
  meanOf,
  roundTo,
  viewValue,
  weekStartOf,
} from './derive';
import { regularityView } from './regularityView';
import { VO2_MAX_UNIT, vo2MaxView } from './vo2MaxView';

/** Days of wear the estimate needs, as the app's building card says. */
export const HABIT_AGE_MIN_WEAR_DAYS = 30;

/** The demo profile's age; there is no profile in the dataset. */
const DEMO_REAL_AGE = 34;

export type HabitAgePace = 'slower' | 'same' | 'faster';

export type HabitAgeHabitKey =
  | 'strength'
  | 'vo2max'
  | 'steps'
  | 'regularity'
  | 'rhr'
  | 'sleep';

export type HabitAgeHabit = {
  key: HabitAgeHabitKey;
  label: string;
  /** The measured input as display text, such as `7h 12m`; null when absent. */
  input: string | null;
  /** Years the habit adds; negative takes years off. */
  effectYears: number;
};

export type HabitAgeCoverage = { n: number; of: number };

export type HabitAgeValue = {
  /** Monday of the display week holding the selected day. */
  weekStart: string;
  /** The day after that week. */
  nextUpdate: string;
  realAge: number;
  age: number;
  low: number;
  high: number;
  /** Years per year: below one is slower, above one is faster. */
  pace: number;
  paceWord: HabitAgePace;
  habits: HabitAgeHabit[];
  wornDays: HabitAgeCoverage;
  fullDays: HabitAgeCoverage;
  sleepNights: HabitAgeCoverage;
};

const STEP_FORMAT = new Intl.NumberFormat('en-US');

function durationText(minutes: number): string {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  return `${Math.floor(rounded / 60)}h ${rounded % 60}m`;
}

function paceWordOf(pace: number): HabitAgePace {
  if (pace < 1) return 'slower';
  if (pace > 1) return 'faster';
  return 'same';
}

function bandWord(band: string): string {
  return band.charAt(0).toUpperCase() + band.slice(1);
}

export function habitAgeView(
  dataset: DemoDataset,
  day: string,
): ViewResult<HabitAgeValue> {
  const endIndex = dayIndexOf(dataset, day);
  if (endIndex < 0) return { status: 'no_data' };
  const endDay = dataset.days[endIndex];
  if (!endDay || isStrapOff(endDay)) return { status: 'no_data' };

  const weekStart = weekStartOf(day);
  const weekFrom = Math.max(0, endIndex - 6);
  const weekDays: DemoDay[] = [];
  for (let index = weekFrom; index <= endIndex; index += 1) {
    const entry = dataset.days[index];
    if (entry) weekDays.push(entry);
  }

  const coverFrom = Math.max(0, endIndex - HABIT_AGE_MIN_WEAR_DAYS + 1);
  const worn = dataset.days
    .slice(coverFrom, endIndex + 1)
    .filter((entry) => hasWear(entry)).length;
  if (worn < HABIT_AGE_MIN_WEAR_DAYS) {
    return { status: 'insufficient', needed: HABIT_AGE_MIN_WEAR_DAYS, have: worn };
  }

  const sleepValues = weekDays.flatMap((entry) => {
    const factor = viewValue(
      sleepScoreView(dataset, entry.date),
      (value) => value.factors.find((item) => item.key === 'asleep') ?? null,
    );
    return factor ? [factor.value] : [];
  });
  const stepValues = weekDays.flatMap((entry) =>
    entry.steps === null ? [] : [entry.steps],
  );
  const rhrValues = weekDays.flatMap((entry) => {
    const value = viewValue(nightVitalsView(dataset, entry.date), (vitals) => vitals.restingHr);
    return value === null ? [] : [value];
  });
  const avgSleep = meanOf(sleepValues);
  const avgSteps = meanOf(stepValues);
  const avgRhr = meanOf(rhrValues);

  const regularity = regularityView(dataset, day, 7);
  const regularityIndex = regularity.status === 'ok' ? regularity.value.index : null;
  const vo2 = vo2MaxView(dataset, day);
  const vo2Value = vo2.status === 'ok' ? vo2.value.value : null;
  const strengthSessions = weekDays.filter((entry) =>
    entry.workouts.some((workout) => workout.sport === 'Strength'),
  ).length;

  const sleepEffect =
    avgSleep === null
      ? 0
      : roundTo(clamp(((450 - avgSleep) / 60) * 0.7, -1.2, 1.2), 1);
  const stepsEffect =
    avgSteps === null
      ? 0
      : roundTo(clamp(((7000 - avgSteps) / 4000) * 0.6, -1, 1), 1);
  const rhrEffect =
    avgRhr === null
      ? 0
      : roundTo(clamp(((avgRhr - 55) / 10) * 0.6, -1, 1), 1);
  const regularityEffect =
    regularityIndex === null
      ? 0
      : roundTo(clamp(((65 - regularityIndex) / 30) * 0.5, -0.8, 0.8), 1);
  const vo2Effect =
    vo2Value === null
      ? 0
      : roundTo(clamp(((42 - vo2Value) / 10) * 0.5, -0.8, 0.8), 1);
  const strengthEffect = roundTo(clamp(-0.3 * strengthSessions, -0.9, 0), 1);

  const habits: HabitAgeHabit[] = [
    {
      key: 'strength',
      label: 'Strength',
      input:
        strengthSessions === 0
          ? 'None'
          : `${strengthSessions} session${strengthSessions === 1 ? '' : 's'}`,
      effectYears: strengthEffect,
    },
    {
      key: 'vo2max',
      label: 'VO2 max',
      input: vo2Value === null ? null : `${vo2Value.toFixed(1)} ${VO2_MAX_UNIT}`,
      effectYears: vo2Effect,
    },
    {
      key: 'steps',
      label: 'Steps',
      input: avgSteps === null ? null : `${STEP_FORMAT.format(Math.round(avgSteps))} a day`,
      effectYears: stepsEffect,
    },
    {
      key: 'regularity',
      label: 'Regularity',
      input:
        regularity.status === 'ok'
          ? `${regularity.value.index} ${bandWord(regularity.value.band)}`
          : null,
      effectYears: regularityEffect,
    },
    {
      key: 'rhr',
      label: 'Resting HR',
      input: avgRhr === null ? null : `${Math.round(avgRhr)} bpm`,
      effectYears: rhrEffect,
    },
    {
      key: 'sleep',
      label: 'Sleep',
      input: avgSleep === null ? null : durationText(avgSleep),
      effectYears: sleepEffect,
    },
  ];

  const totalEffect = roundTo(
    habits.reduce((sum, habit) => sum + habit.effectYears, 0),
    1,
  );
  const age = roundTo(clamp(DEMO_REAL_AGE + totalEffect, 18, 90), 1);
  const pace = roundTo(clamp(1 + totalEffect / 20, 0.4, 2.5), 1);

  const fullDays = dataset.days
    .slice(coverFrom, endIndex + 1)
    .filter((entry) => entry.steps !== null && entry.sleep.main !== null).length;
  const sleepNights = dataset.days
    .slice(Math.max(0, endIndex - 6), endIndex + 1)
    .filter((entry) => entry.sleep.main !== null).length;

  return {
    status: 'ok',
    value: {
      weekStart,
      nextUpdate: addDays(weekStart, 7),
      realAge: DEMO_REAL_AGE,
      age,
      low: roundTo(age - 1.4, 1),
      high: roundTo(age + 1.6, 1),
      pace,
      paceWord: paceWordOf(pace),
      habits,
      wornDays: { n: worn, of: HABIT_AGE_MIN_WEAR_DAYS },
      fullDays: { n: Math.min(fullDays, 20), of: 20 },
      sleepNights: { n: Math.min(sleepNights, 7), of: 7 },
    },
  };
}
