/** The server's answers as the days the cards read. */
import { addDays, anchorFromDate } from '@shared/lib/dates';
import { dayAt } from '@shared/lib/dashboard/days';
import {
  CONTRIBUTOR_NAMES,
  STRAP_PARTS,
  type ActivitySession,
  type Contributor,
  type HealthDay,
  type Readiness,
  type Sample,
  type SleepSession,
  type SleepStage,
  type StrapPart,
  type StrapRead,
} from '@shared/lib/health/types';
import { HISTORY_DAYS, type Block } from './blocks';

/** The strap's own record of a night; servers before 1.0.7 send none, or no `holdingBack`. */
type ServerStrapRead = {
  sleepHrvMs: number | null;
  sleepRhrBpm: number | null;
  components: Record<StrapPart, number | null>;
  holdingBack?: string[];
};

export type DailyRow = {
  dayKey: string;
  steps: number | null;
  restingHr: number | null;
  hrvRmssd: number | null;
  respRate: number | null;
  spo2Avg: number | null;
  spo2Samples: number;
  stressAvg: number | null;
  skinTempNightC: number | null;
  skinTempDeviationC: number | null;
  workoutCalories: number | null;
  trainingLoad: number | null;
  paiScore: number | null;
  readiness: number | null;
  readinessStatus: string | null;
  readinessBand: Readiness['band'];
  verdict: Readiness['verdict'];
  readinessComponents: { components: Contributor[] } | null;
  recoveryBaseline: { nightsScored: number } | null;
  strapReadiness?: ServerStrapRead | null;
  timeInBedMins: number | null;
  sleepEfficiencyPct: number | null;
};

export type ServerSleep = {
  startedAt: string;
  endedAt: string;
  totalMins: number;
  deepMins: number;
  remMins: number;
  lightMins: number;
  wakeMins: number;
  stagesTruncated: boolean;
  stages: { start: string; end: string; type: number }[];
};

export type Night = { dayKey: string; main: ServerSleep | null; naps: ServerSleep[] };

export type ServerActivity = {
  id: string;
  dayKey: string;
  auto: boolean;
  sportName: string;
  startedAt: string;
  endedAt: string;
  durationSec: number;
  calories: number | null;
  steps: number | null;
  minHr: number | null;
  avgHr: number | null;
  maxHr: number | null;
};

/** What the server answered for one block; undefined while there is no answer. */
export type Answer<T> = (Block & T) | undefined;

const STAGES: Record<number, SleepStage> = { 4: 'light', 5: 'deep', 7: 'awake', 8: 'rem' };

/** The IST day the data reaches, never after today. */
export function latestDay(dataThrough: string | null, now = new Date()): string {
  const today = anchorFromDate(now);
  const through = dataThrough ? anchorFromDate(new Date(dataThrough)) : today;
  return through < today ? through : today;
}

/** To one decimal, as the day's own HRV and resting heart rate come, so that both round to the same whole number. */
function contributorValue({ name, value }: Contributor): number | null {
  const measured = name === 'hrv' || name === 'sleeping_hr';
  return measured && value !== null ? Math.round(value * 10) / 10 : value;
}

function strapReadOf(read: ServerStrapRead): StrapRead {
  return {
    parts: read.components,
    holdingBack: STRAP_PARTS.filter((part) => read.holdingBack?.includes(part)),
    sleepHrv: read.sleepHrvMs,
    sleepRhr: read.sleepRhrBpm,
  };
}

function readinessOf(row: DailyRow | undefined): Readiness {
  const known = row?.readinessComponents?.components.filter(({ name }) => CONTRIBUTOR_NAMES.includes(name)) ?? [];
  // Servers up to 1.0.6 send a score they calculated, without strapReadiness.
  const scored = row?.readinessStatus === 'scored' && row.strapReadiness ? row : null;
  return {
    status: scored ? 'scored' : 'no_data',
    score: scored?.readiness ?? null,
    band: scored?.readinessBand ?? null,
    verdict: scored?.verdict ?? null,
    nightsScored: row?.recoveryBaseline?.nightsScored ?? null,
    strap: row?.strapReadiness ? strapReadOf(row.strapReadiness) : null,
    contributors: known.map((component) => {
      const { name, delta, effect } = component;
      return { name, value: contributorValue(component), delta, effect };
    }),
  };
}

function sleepOf(session: ServerSleep, timeInBed: number | null, efficiency: number | null): SleepSession {
  return {
    start: Date.parse(session.startedAt),
    end: Date.parse(session.endedAt),
    asleep: session.totalMins,
    deep: session.deepMins,
    light: session.lightMins,
    rem: session.remMins,
    wake: session.wakeMins,
    timeInBed,
    efficiency,
    truncated: session.stagesTruncated,
    stages: session.stages.map(({ start, end, type }) => ({
      stage: STAGES[type]!,
      start: Date.parse(start),
      end: Date.parse(end),
    })),
  };
}

function activityOf(activity: ServerActivity): ActivitySession {
  const name = activity.sportName || 'Workout';
  return {
    id: activity.id,
    title: name[0]!.toUpperCase() + name.slice(1),
    start: Date.parse(activity.startedAt),
    end: Date.parse(activity.endedAt),
    minutes: Math.round(activity.durationSec / 60),
    calories: activity.calories,
    steps: activity.steps,
    heartRate: { min: activity.minHr, average: activity.avgHr, max: activity.maxHr },
  };
}

export type CompactDay = { startTime: string; offsets: number[]; values: number[] };

/** The server's compact samples: seconds after each day's start, beside their values. */
export function samplesOf(days: readonly CompactDay[]): Sample[] {
  return days.flatMap(({ startTime, offsets, values }) => {
    const start = Date.parse(startTime);
    return offsets.map((offset, index) => ({ time: start + offset * 1000, value: values[index]! }));
  });
}

/** The samples taken while asleep: the server's nightly values count only those. */
export function duringSleep(samples: readonly Sample[], { start, end }: { start: number; end: number }): Sample[] {
  return samples.filter(({ time }) => time >= start && time < end);
}

export function healthDay(
  date: string,
  row: DailyRow | undefined,
  night: Night | undefined,
  activities: readonly ServerActivity[],
): HealthDay {
  return {
    date,
    recorded: row !== undefined,
    readiness: readinessOf(row),
    steps: row?.steps ?? null,
    stress: row?.stressAvg ?? null,
    pai: row?.paiScore ?? null,
    trainingLoad: row?.trainingLoad ?? null,
    workoutCalories: row?.workoutCalories ?? null,
    hrv: row?.hrvRmssd ?? null,
    restingHr: row?.restingHr ?? null,
    respiration: row?.respRate ?? null,
    spo2: { value: row?.spo2Avg ?? null, samples: row?.spo2Samples ?? null },
    skinTemperature: { value: row?.skinTempNightC ?? null, deviation: row?.skinTempDeviationC ?? null },
    sleep: {
      main: night?.main ? sleepOf(night.main, row?.timeInBedMins ?? null, row?.sleepEfficiencyPct ?? null) : null,
      naps: night?.naps.map((nap) => sleepOf(nap, nap.totalMins + nap.wakeMins, null)) ?? [],
    },
    workouts: activities.filter((activity) => !activity.auto).map(activityOf),
    movement: activities.filter((activity) => activity.auto).map(activityOf),
    heartRate: null,
    skinTemperatureSamples: null,
  };
}

/** Every day of the year ending on `latest`, oldest first, from the blocks that have answered. */
export function healthDays(
  latest: string,
  daily: readonly Answer<{ days: DailyRow[] }>[],
  sleep: readonly Answer<{ days: Night[] }>[],
  activities: readonly Answer<{ activities: ServerActivity[] }>[],
): HealthDay[] {
  const rows = new Map(daily.flatMap((answer) => answer?.days ?? []).map((row) => [row.dayKey, row]));
  const nights = new Map(sleep.flatMap((answer) => answer?.days ?? []).map((night) => [night.dayKey, night]));
  const sessions = new Map<string, ServerActivity[]>();
  for (const activity of activities.flatMap((answer) => answer?.activities ?? [])) {
    const ofDay = sessions.get(activity.dayKey);
    if (ofDay) ofDay.push(activity);
    else sessions.set(activity.dayKey, [activity]);
  }
  return Array.from({ length: HISTORY_DAYS }, (_, index) => {
    const date = addDays(latest, index - (HISTORY_DAYS - 1));
    const day = healthDay(date, rows.get(date), nights.get(date), sessions.get(date) ?? []);
    const answered = daily.some((answer) => answer && answer.from <= date && date <= answer.to);
    return answered ? day : { ...day, unloaded: true };
  });
}

/** The days with the samples of `date` on them; skin temperature only from its main sleep. */
export function withSamples(
  days: readonly HealthDay[],
  date: string,
  heartRate: readonly Sample[] | undefined,
  temperature: readonly Sample[] | undefined,
): readonly HealthDay[] {
  const day = dayAt(days, date);
  if (!day || (!heartRate && !temperature)) return days;
  const night = day.sleep.main;
  const sampled = {
    ...day,
    heartRate: heartRate ?? null,
    skinTemperatureSamples: temperature && night ? duringSleep(temperature, night) : null,
  };
  return days.map((other) => (other === day ? sampled : other));
}
