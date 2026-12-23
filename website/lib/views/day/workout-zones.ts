/**
 * A workout's time in heart-rate zones: the app's five zones as fractions of
 * the maximum heart rate (50, 60, 70, 80 and 90 percent) with the app's
 * default maximum of 190 bpm when no personal maximum is known. Each
 * five-minute sample covers its own five-minute interval, so the zone minutes
 * add up to the workout's length.
 */
import type { DemoDataset } from '@shared/lib/demo';
import { minuteOf } from '@shared/lib/format';
import type { ViewResult } from '@shared/lib/views/types';

/** The app's fixed reference maximum when no personal maximum is known. */
export const DEFAULT_MAX_HR = 190;
/** Zone lower bounds as a share of the maximum; the app's rest + 5-zone model. */
export const ZONE_STARTS_PCT = [50, 60, 70, 80, 90] as const;
/** The longest a five-minute sample stands for. */
const SAMPLE_MINUTES = 5;

export type WorkoutZone = {
  /** 1 to 5, ascending. */
  zone: number;
  lowBpm: number;
  /** Null for the open top zone. */
  highBpm: number | null;
  seconds: number;
  minutes: number;
};

export type WorkoutZones = {
  maxHr: number;
  zones: WorkoutZone[];
  totalSeconds: number;
};

/** The first bpm of a zone at `pct` percent of `maxHr`, as the app rounds it. */
function startBpm(pct: number, maxHr: number): number {
  return Math.ceil((pct * maxHr) / 100 - 0.001);
}

/** The zone of `bpm`, 1 to 5; a valid reading below the first zone reads as zone 1. */
export function zoneOf(bpm: number, maxHr = DEFAULT_MAX_HR): number {
  const pct = (bpm * 100) / maxHr;
  let zone = 1;
  for (let i = 0; i < ZONE_STARTS_PCT.length; i += 1) {
    if (pct >= (ZONE_STARTS_PCT[i] as number) - 0.001) zone = i + 1;
  }
  return zone;
}

export function workoutZonesView(dataset: DemoDataset, workoutId: string): ViewResult<WorkoutZones> {
  for (const day of dataset.days) {
    const workout = day.workouts.find((entry) => entry.id === workoutId);
    if (!workout) continue;
    const series = day.heartRate;
    if (!series) return { status: 'no_data' };

    const start = minuteOf(workout.start);
    const end = start + workout.durationMin;
    const samples = series.offsets.flatMap((offset, index) => {
      const value = series.values[index];
      if (value === undefined || offset < start || offset >= end) return [];
      return [{ offset, bpm: value }];
    });
    if (samples.length === 0) return { status: 'no_data' };

    const seconds = Array.from({ length: 5 }, () => 0);
    samples.forEach((sample, index) => {
      const next = samples[index + 1]?.offset ?? end;
      const dwell = Math.min(SAMPLE_MINUTES, Math.max(0, next - sample.offset));
      seconds[zoneOf(sample.bpm) - 1] = (seconds[zoneOf(sample.bpm) - 1] ?? 0) + dwell * 60;
    });

    const bounds = ZONE_STARTS_PCT.map((pct) => startBpm(pct, DEFAULT_MAX_HR));
    const zones: WorkoutZone[] = bounds.map((lowBpm, index) => ({
      zone: index + 1,
      lowBpm,
      highBpm: index < bounds.length - 1 ? (bounds[index + 1] as number) - 1 : null,
      seconds: seconds[index] ?? 0,
      minutes: Math.round((seconds[index] ?? 0) / 60),
    }));

    return {
      status: 'ok',
      value: {
        maxHr: DEFAULT_MAX_HR,
        zones,
        totalSeconds: seconds.reduce((sum, value) => sum + value, 0),
      },
    };
  }
  return { status: 'no_data' };
}
