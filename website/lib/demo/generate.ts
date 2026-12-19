import { addDays, isoAt } from './dates';
import { hashSeed, mulberry32 } from './rng';
import {
  bandFor,
  MIN_BASELINE_NIGHTS,
  MIN_SPO2_SAMPLES,
  sleepEfficiency,
  verdictFor,
} from './rules';
import type {
  CompactSeries,
  DemoCoverage,
  DemoDataset,
  DemoDay,
  Movement,
  Readiness,
  ReadinessContributor,
  ReadinessContributorEffect,
  ReadinessStatus,
  ReadinessVerdict,
  SkinTemperature,
  SleepDay,
  SleepSession,
  SleepStages,
  Spo2,
  Stress,
  Workout,
} from './types';

export const DEMO_SEED = 20_261_220;

/** The dataset spans one year, ending on the anchor day. */
export const DEMO_DAYS = 365;

/** The first nights only build a baseline; readiness stays unscored. */
export const CALIBRATION_NIGHTS = MIN_BASELINE_NIGHTS;

const ANCHOR_INDEX = DEMO_DAYS - 1;

type Gap = readonly [start: number, end: number];

/** Strap-off windows by day index. Each is several days long. */
const STRAP_OFF: readonly Gap[] = [
  [57, 59],
  [141, 142],
  [233, 236],
  [319, 320],
];

const TRUNCATED_NIGHT_INDEX = 188;

const SPORTS = ['Run', 'Ride', 'Swim', 'Strength', 'Hike', 'Yoga'] as const;
const STEP_SPORTS: Record<string, true> = { Run: true, Hike: true };

const CONTRIBUTOR_NAMES = ['hrv', 'sleep', 'sleeping_hr', 'load'] as const;
const CONTRIBUTOR_WEIGHTS = [0.4, 0.3, 0.2, 0.1] as const;

/** Slow and weekly waves so the year reads like real recovery, not a repeating pattern. */
function scoreCenter(index: number): number {
  return 58 + 16 * Math.sin(index / 9) + 18 * Math.sin(index / 2.2 + 1);
}

type UnscoredStatus = Exclude<ReadinessStatus, 'scored'>;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function buildMainSleep(date: string, index: number, rng: () => number): SleepSession {
  const timeInBed = 450 + Math.round(rng() * 60);
  const wake = 12 + Math.round(rng() * 30);
  const asleep = timeInBed - wake;
  const deep = Math.round(asleep * (0.18 + rng() * 0.06));
  const rem = Math.round(asleep * (0.2 + rng() * 0.06));
  const stages: SleepStages = { deep, light: asleep - deep - rem, rem, wake };
  const startMin = -(35 + Math.round(rng() * 55));
  return {
    start: isoAt(date, startMin),
    end: isoAt(date, startMin + timeInBed),
    stages,
    timeInBed,
    efficiency: sleepEfficiency(stages),
    truncated: index === TRUNCATED_NIGHT_INDEX,
  };
}

function buildNap(date: string, n: number, rng: () => number): SleepSession {
  const stages: SleepStages = {
    deep: Math.round(rng() * 6),
    light: 12 + Math.round(rng() * 18),
    rem: Math.round(rng() * 5),
    wake: 1 + Math.round(rng() * 4),
  };
  const timeInBed = stages.deep + stages.light + stages.rem + stages.wake;
  const startMin = 13 * 60 + 15 + n * 75 + Math.round(rng() * 20);
  return {
    start: isoAt(date, startMin),
    end: isoAt(date, startMin + timeInBed),
    stages,
    timeInBed,
    efficiency: sleepEfficiency(stages),
    truncated: false,
  };
}

function buildSleepDay(
  date: string,
  index: number,
  rng: () => number,
): SleepDay & { main: SleepSession } {
  const main = buildMainSleep(date, index, rng);
  const napCount = index % 17 === 0 ? 2 : index % 9 === 3 ? 1 : 0;
  const naps: SleepSession[] = [];
  for (let n = 0; n < napCount; n += 1) naps.push(buildNap(date, n, rng));
  return { date, main, naps };
}

function buildWorkouts(date: string, index: number, rng: () => number): Workout[] {
  if (index % 3 !== 1) return [];
  const sport = SPORTS[Math.floor(rng() * SPORTS.length)] ?? 'Run';
  const durationMin = 25 + Math.round(rng() * 65);
  const calories = Math.round(durationMin * (6 + rng() * 6));
  const steps = STEP_SPORTS[sport] ? Math.round(durationMin * (90 + rng() * 70)) : 0;
  const min = 78 + Math.round(rng() * 28);
  const avg = min + 25 + Math.round(rng() * 25);
  const max = avg + 18 + Math.round(rng() * 22);
  const startMin = 7 * 60 + Math.round(rng() * 600);
  return [
    {
      id: `workout-${index}-0`,
      sport,
      start: isoAt(date, startMin),
      durationMin,
      calories,
      steps,
      hr: { min, avg, max },
    },
  ];
}

function buildMovement(date: string, index: number, rng: () => number): Movement[] {
  const count = 1 + (index % 3);
  const movement: Movement[] = [];
  for (let n = 0; n < count; n += 1) {
    const durationMin = 8 + Math.round(rng() * 27);
    const steps = Math.round(durationMin * (85 + rng() * 65));
    const calories = Math.round(durationMin * (4 + rng() * 3));
    const min = 72 + Math.round(rng() * 20);
    const avg = min + 15 + Math.round(rng() * 20);
    const max = avg + 12 + Math.round(rng() * 15);
    movement.push({
      id: `movement-${index}-${n}`,
      kind: (index + n) % 2 === 0 ? 'Walk' : 'Run',
      start: isoAt(date, 8 * 60 + n * 170 + Math.round(rng() * 50)),
      durationMin,
      steps,
      calories,
      hr: { min, avg, max },
    });
  }
  return movement;
}

/** Minutes after midnight of an IST timestamp, read from the string. */
function clockMinutes(iso: string): number {
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
}

/**
 * The day's five-minute heart rate. A workout lifts the samples inside its
 * window around the workout's own minimum, average and peak, so the line, the
 * zone split and the workout's key stats tell the same story.
 */
function buildHeartRate(date: string, workouts: readonly Workout[], rng: () => number): CompactSeries {
  const offsets: number[] = [];
  const values: number[] = [];
  for (let point = 0; point < 288; point += 1) {
    const offset = point * 5;
    const hour = offset / 60;
    const base = hour >= 7 ? 66 : 54;
    const drift = 9 * Math.sin((point / 288) * Math.PI * 2);
    const rest = base + drift + rng() * 10;

    let value = rest;
    for (const workout of workouts) {
      const start = clockMinutes(workout.start);
      const share = (offset - start) / workout.durationMin;
      if (share < 0 || share >= 1) continue;
      const ramp = Math.min(1, share / 0.15) * Math.min(1, (1 - share) / 0.1);
      const climb = workout.hr.min + (workout.hr.avg - workout.hr.min) * ramp;
      const wave = Math.sin(share * Math.PI * 5) * (workout.hr.max - workout.hr.avg) * ramp;
      value = clamp(climb + wave, workout.hr.min, workout.hr.max);
      break;
    }

    offsets.push(offset);
    values.push(Math.round(value));
  }
  return { start: isoAt(date, 0), offsets, values };
}

/** Nightly skin temperature: a gentle dip around the night's mean, 22:00 to 07:00. */
function buildSkinTemperatureSeries(date: string, mean: number, rng: () => number): CompactSeries {
  const offsets: number[] = [];
  const values: number[] = [];
  const points = 108;
  for (let point = 0; point < points; point += 1) {
    const dip = -0.4 * Math.sin((point / (points - 1)) * Math.PI);
    offsets.push(point * 5);
    values.push(round1(mean + dip + (rng() - 0.5) * 0.3));
  }
  return { start: isoAt(date, -120), offsets, values };
}

function buildStress(rng: () => number): Stress {
  const average = 24 + Math.round(rng() * 62);
  const highShare = clamp((average - 50) / 100, 0, 0.55);
  const rest = 1 - highShare;
  const lowShare = clamp((75 - average) / 60, 0.1, 0.85);
  const low = Math.round(960 * rest * lowShare);
  const high = Math.round(960 * highShare);
  return { average, zones: { low, medium: 960 - low - high, high } };
}

function effectFor(points: number, weight: number): ReadinessContributorEffect {
  const delta = points - 50 * weight;
  if (delta >= 2) return 'positive';
  if (delta <= -2) return 'negative';
  return 'neutral';
}

function buildContributors(
  score: number,
  values: readonly number[],
): ReadinessContributor[] {
  const points = CONTRIBUTOR_WEIGHTS.map((weight) => Math.round(score * weight));
  const total = points.reduce((sum, point) => sum + point, 0);
  const last = points.length - 1;
  points[last] = (points[last] ?? 0) + (score - total);

  return points.map((point, index) => {
    const weight = CONTRIBUTOR_WEIGHTS[index] ?? 0;
    return {
      name: CONTRIBUTOR_NAMES[index] ?? 'load',
      value: values[index] ?? 0,
      weight,
      points: point,
      effect: effectFor(point, weight),
    };
  });
}

function buildScoredReadiness(
  index: number,
  baselineNights: number,
  hrv: number,
  sleepMins: number,
  restingHr: number,
  trimp: number,
  rng: () => number,
): Readiness {
  const score = clamp(Math.round(scoreCenter(index) + (rng() - 0.5) * 24), 3, 98);
  const verdict = verdictFor(score);
  const reads: Record<ReadinessVerdict, string> = {
    Push: `Strong recovery. HRV ${hrv} ms and ${sleepMins} min asleep support a harder session.`,
    Train: `Ready to train. HRV ${hrv} ms sits near your baseline after ${sleepMins} min asleep.`,
    Easy: `Keep it easy. HRV ${hrv} ms and ${sleepMins} min asleep look steady, not fresh.`,
    Rest: `Rest today. HRV ${hrv} ms is below your baseline after ${sleepMins} min asleep.`,
  };
  return {
    status: 'scored',
    score,
    band: bandFor(score),
    verdict,
    baselineNights,
    contributors: buildContributors(score, [hrv, sleepMins, restingHr, trimp]),
    dailyRead: reads[verdict],
  };
}

function buildUnscoredReadiness(
  status: UnscoredStatus,
  index: number,
  baselineNights: number,
): Readiness {
  const dailyRead =
    status === 'calibrating'
      ? `Night ${index + 1} of ${CALIBRATION_NIGHTS}. Still learning your baseline.`
      : status === 'no_data'
        ? 'No strap data for this day.'
        : status === 'no_baseline'
          ? 'Back after a gap. Rebuilding your baseline.'
          : 'Your night is still syncing.';
  return {
    status,
    score: null,
    band: null,
    verdict: null,
    baselineNights,
    contributors: [],
    dailyRead,
  };
}

function buildDay(date: string, index: number, seed: number, baselineNights: number): DemoDay {
  if (STRAP_OFF.some(([start, end]) => index >= start && index <= end)) {
    return {
      date,
      readiness: buildUnscoredReadiness('no_data', index, baselineNights),
      steps: null,
      stress: null,
      pai: null,
      trimp: null,
      workoutCalories: null,
      sleep: { date, main: null, naps: [] },
      workouts: [],
      movement: [],
      heartRate: null,
      hrv: null,
      sdnn: null,
      respiration: null,
      spo2: { value: null, samples: 0 },
      skinTemperature: { value: null, deviation: null },
      skinTemperatureSeries: null,
    };
  }

  const sleepRng = mulberry32(hashSeed(seed, index, 2));
  const activityRng = mulberry32(hashSeed(seed, index, 3));
  const vitalsRng = mulberry32(hashSeed(seed, index, 4));
  const stressRng = mulberry32(hashSeed(seed, index, 5));
  const hrRng = mulberry32(hashSeed(seed, index, 6));
  const readinessRng = mulberry32(hashSeed(seed, index, 7));
  const overnightRng = mulberry32(hashSeed(seed, index, 8));

  const sleep = buildSleepDay(date, index, sleepRng);
  const workouts = buildWorkouts(date, index, activityRng);
  const movement = buildMovement(date, index, activityRng);
  const workoutCalories = workouts.reduce((sum, workout) => sum + workout.calories, 0);
  const exerciseMins = workouts.reduce((sum, workout) => sum + workout.durationMin, 0);
  const workoutSteps = workouts.reduce((sum, workout) => sum + workout.steps, 0);
  const movementSteps = movement.reduce((sum, item) => sum + item.steps, 0);
  const steps = workoutSteps + movementSteps + 1500 + Math.round(activityRng() * 3500);
  const stress = buildStress(stressRng);
  const trimp = Math.round(exerciseMins * (1.2 + activityRng() * 0.8) + 6 + activityRng() * 10);
  const pai = index % 13 === 5 ? 0 : Math.round(12 + activityRng() * 61);

  const hrv = 28 + Math.round(vitalsRng() * 65);
  const respiration = round1(12 + vitalsRng() * 5.5);
  const restingHr = 48 + Math.round(vitalsRng() * 12);
  const samples = index % 17 === 6 ? 2 : Math.round(vitalsRng() * 9);
  const spo2: Spo2 = {
    value: samples >= MIN_SPO2_SAMPLES ? 94 + Math.round(vitalsRng() * 5) : null,
    samples,
  };
  const skinTemperature: SkinTemperature = {
    value: round1(33.6 + vitalsRng() * 1.8),
    deviation: round1(-0.5 + vitalsRng()),
  };
  const sdnn = 22 + Math.round(overnightRng() * 58);

  const status: ReadinessStatus =
    index < CALIBRATION_NIGHTS
      ? 'calibrating'
      : STRAP_OFF.some(([, end]) => index === end + 1)
        ? 'no_baseline'
        : 'scored';

  return {
    date,
    readiness:
      status === 'scored'
        ? buildScoredReadiness(
            index,
            baselineNights,
            hrv,
            sleep.main.timeInBed,
            restingHr,
            trimp,
            readinessRng,
          )
        : buildUnscoredReadiness(status, index, baselineNights),
    steps,
    stress,
    pai,
    trimp,
    workoutCalories,
    sleep,
    workouts,
    movement,
    heartRate: buildHeartRate(date, workouts, hrRng),
    hrv,
    sdnn,
    respiration,
    spo2,
    skinTemperature,
    skinTemperatureSeries: buildSkinTemperatureSeries(date, skinTemperature.value ?? 34, overnightRng),
  };
}

/**
 * Build the pre-sync and post-sync datasets for one seed and anchor. Values
 * depend only on the day index, so changing the anchor shifts dates and
 * timestamps while every measurement stays identical.
 */
export function buildDemo(opts: {
  seed: number;
  anchor: string;
}): { pre: DemoDataset; post: DemoDataset } {
  const { seed, anchor } = opts;
  const days: DemoDay[] = [];
  let recordedNights = 0;

  for (let index = 0; index < DEMO_DAYS; index += 1) {
    const date = addDays(anchor, index - ANCHOR_INDEX);
    const day = buildDay(date, index, seed, recordedNights);
    days.push(day);
    if (day.sleep.main) recordedNights += 1;
  }

  const postAnchor = days[ANCHOR_INDEX];
  if (!postAnchor) throw new RangeError('Demo dataset is missing its anchor day');

  const preAnchor: DemoDay = {
    ...postAnchor,
    readiness: buildUnscoredReadiness(
      'pending',
      ANCHOR_INDEX,
      postAnchor.readiness.baselineNights,
    ),
    sleep: { ...postAnchor.sleep, main: null },
    heartRate: null,
    hrv: null,
    sdnn: null,
    respiration: null,
    spo2: { value: null, samples: 0 },
    skinTemperature: { value: null, deviation: null },
    skinTemperatureSeries: null,
  };

  const previousDate = addDays(anchor, -1);
  const preCoverage: DemoCoverage = {
    lastIngest: isoAt(previousDate, 22 * 60 + 30),
    dataThrough: previousDate,
    streams: 15,
  };
  const postCoverage: DemoCoverage = {
    lastIngest: isoAt(anchor, 7 * 60 + 30),
    dataThrough: anchor,
    streams: 16,
  };

  return {
    pre: {
      anchor,
      days: days.map((day, index) => (index === ANCHOR_INDEX ? preAnchor : day)),
      coverage: preCoverage,
    },
    post: { anchor, days, coverage: postCoverage },
  };
}
