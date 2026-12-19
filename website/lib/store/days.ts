import { diffDays, type DemoDataset, type DemoDay } from '../demo';

/** Clamp a day key into `[min, max]`; day keys compare as plain strings. */
export function clampDay(day: string, min: string, max: string): string {
  if (day < min) return min;
  if (day > max) return max;
  return day;
}

export function firstDay(dataset: DemoDataset): string {
  return dataset.days[0]?.date ?? dataset.anchor;
}

/** The record for a day key, or undefined outside the dataset. */
export function dayAt(dataset: DemoDataset, date: string): DemoDay | undefined {
  const day = dataset.days[diffDays(date, firstDay(dataset))];
  return day?.date === date ? day : undefined;
}

/**
 * The `length` days ending on `end`, oldest first. A day before the first
 * recorded day is `undefined`, so callers can draw it as empty.
 */
export function windowDays(
  dataset: DemoDataset,
  end: string,
  length: number,
): (DemoDay | undefined)[] {
  const first = diffDays(end, firstDay(dataset)) - length + 1;
  return Array.from({ length }, (_, offset) => {
    const index = first + offset;
    return index >= 0 ? dataset.days[index] : undefined;
  });
}
