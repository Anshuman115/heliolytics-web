/**
 * Shared helpers for the day views. Every view is pure: the dataset and the
 * selected day are the only inputs, and no helper reads the clock.
 */
import { diffDays, hashSeed, mulberry32 } from '../../demo';
import type { DemoDataset, DemoDay, SleepSession } from '../../demo';

/** The dataset position of a day key; -1 when the key is outside the dataset. */
export function dayIndex(dataset: DemoDataset, day: string): number {
  const first = dataset.days[0]?.date;
  if (!first) return -1;
  const index = diffDays(day, first);
  if (index < 0 || index >= dataset.days.length) return -1;
  return dataset.days[index]?.date === day ? index : -1;
}

export function dayAt(dataset: DemoDataset, day: string): DemoDay | undefined {
  const index = dayIndex(dataset, day);
  return index < 0 ? undefined : dataset.days[index];
}

/** A strap-off day recorded nothing, so every daytime view says so explicitly. */
export function strapOff(day: DemoDay): boolean {
  return day.steps === null;
}

/**
 * A fixed per-view salt plus the dataset's day index. Values derived from it
 * stay identical when the same day index moves to a different anchor date.
 */
export function seeded(index: number, salt: number): () => number {
  return mulberry32(hashSeed(index, salt));
}

export function seededInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** The 30 days before `index`, oldest first; fewer near the start of the dataset. */
export function precedingDays(dataset: DemoDataset, index: number, count: number): DemoDay[] {
  return dataset.days.slice(Math.max(0, index - count), index);
}

/** Minutes asleep: deep, light and REM. Wake is time in bed, not sleep. */
export function asleepMinutes(session: SleepSession): number {
  return session.stages.deep + session.stages.light + session.stages.rem;
}

/**
 * The night's resting heart rate. The day carries it as the readiness
 * contributor `sleeping_hr`; before the first baseline the contributor list is
 * empty, so the lowest recorded heart rate stands in. The app itself shows the
 * served resting HR.
 */
export function restingHeartRate(day: DemoDay): number | null {
  const contributor = day.readiness.contributors.find((entry) => entry.name === 'sleeping_hr');
  if (contributor && contributor.value !== null) return Math.round(contributor.value);
  const values = day.heartRate?.values;
  if (!values || values.length === 0) return null;
  let lowest = values[0] ?? 0;
  for (const value of values) {
    if (value < lowest) lowest = value;
  }
  return lowest;
}

/** Wall-clock minutes of an IST ISO timestamp, `HH:MM` read as minutes. */
export function minuteOfIso(iso: string): number {
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
}

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle] ?? 0;
  return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

function percentileOfSorted(sorted: readonly number[], p: number): number {
  const position = p * (sorted.length - 1);
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower] ?? 0;
  const part = position - lower;
  return (sorted[lower] ?? 0) * (1 - part) + (sorted[upper] ?? 0) * part;
}

/**
 * The 25th and 75th percentile of the values, as the backend's usual band.
 * Fewer than `minimum` values have no band.
 */
export function percentileBand(
  values: readonly number[],
  minimum: number,
): { low: number; high: number } | null {
  if (values.length < minimum) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return { low: percentileOfSorted(sorted, 0.25), high: percentileOfSorted(sorted, 0.75) };
}

/** The app's scoring floor for a full worn day. */
export const FULL_WEAR_MIN = 600;
