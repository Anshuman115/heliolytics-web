/** The demo data as the dashboard cards read it. */
import type { ActivitySession, HealthDay, Sample, SleepSession } from '../health/types';
import { restingHeartRate, strapOff } from '../views/day/helpers';
import { demoStages } from './stages';
import type { CompactSeries, DemoDataset, DemoDay, SleepSession as DemoSession } from './types';

const MINUTE_MS = 60_000;

/** Runs `make` on first use only: a year of stage spans and samples is far more than a page shows. */
function once<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= make());
}

function sessionOf(session: DemoSession): SleepSession {
  const { deep, light, rem, wake } = session.stages;
  const stages = once(() => demoStages(session));
  return {
    start: Date.parse(session.start),
    end: Date.parse(session.end),
    asleep: deep + light + rem,
    deep,
    light,
    rem,
    wake,
    timeInBed: session.timeInBed,
    efficiency: session.efficiency,
    truncated: session.truncated,
    get stages() {
      return stages();
    },
  };
}

function activityOf(
  id: string,
  title: string,
  from: string,
  minutes: number,
  calories: number,
  steps: number,
  hr: { min: number; avg: number; max: number },
): ActivitySession {
  const start = Date.parse(from);
  return {
    id,
    title,
    start,
    end: start + minutes * MINUTE_MS,
    minutes,
    calories,
    steps,
    heartRate: { min: hr.min, average: hr.avg, max: hr.max },
  };
}

function samplesOf(series: CompactSeries): Sample[] {
  const start = Date.parse(series.start);
  return series.offsets.map((offset, index) => ({ time: start + offset * MINUTE_MS, value: series.values[index]! }));
}

function toHealthDay(day: DemoDay): HealthDay {
  const { main, naps } = day.sleep;
  const { heartRate, skinTemperatureSeries } = day;
  const heart = heartRate && once(() => samplesOf(heartRate));
  const skin = skinTemperatureSeries && once(() => samplesOf(skinTemperatureSeries));
  return {
    date: day.date,
    recorded: !strapOff(day),
    readiness: day.readiness,
    steps: day.steps,
    stress: day.stress?.average ?? null,
    pai: day.pai,
    trainingLoad: day.trimp,
    workoutCalories: day.workoutCalories,
    hrv: day.hrv,
    // The night's vitals exist only for a recorded night.
    restingHr: main ? restingHeartRate(day) : null,
    respiration: day.respiration,
    spo2: day.spo2,
    skinTemperature: day.skinTemperature,
    sleep: { main: main && sessionOf(main), naps: naps.map(sessionOf) },
    workouts: day.workouts.map((workout) =>
      activityOf(workout.id, workout.sport, workout.start, workout.durationMin, workout.calories, workout.steps, workout.hr),
    ),
    movement: day.movement.map((item) =>
      activityOf(item.id, item.kind, item.start, item.durationMin, item.calories, item.steps, item.hr),
    ),
    get heartRate() {
      return heart && heart();
    },
    get skinTemperatureSamples() {
      return skin && skin();
    },
  };
}

const days = new WeakMap<DemoDay, HealthDay>();
const datasets = new WeakMap<DemoDataset, readonly HealthDay[]>();

export function healthDay(day: DemoDay): HealthDay {
  let converted = days.get(day);
  if (!converted) days.set(day, (converted = toHealthDay(day)));
  return converted;
}

/** Converted once per dataset; the two datasets share every day but the anchor. */
export function healthDays(dataset: DemoDataset): readonly HealthDay[] {
  let converted = datasets.get(dataset);
  if (!converted) datasets.set(dataset, (converted = dataset.days.map(healthDay)));
  return converted;
}
