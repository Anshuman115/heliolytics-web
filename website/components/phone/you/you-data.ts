import type { DemoDataset } from '@/lib/demo';
import { rangeDays } from '@/lib/store';
import { asleepMinutes, sleepScoreView, yourNormalView } from '@/lib/views';

/**
 * The You tab's data, read from the demo dataset and its views. The records
 * card reports values the dataset already holds; it derives no score.
 */

/** Days the records card counts, as the app's `recordDays`. */
export const RECORD_DAYS = 30;

/** Fewer days with a value than this leaves the card saying no records yet. */
export const RECORD_MIN_DAYS = 3;

export type YouBaseline = {
  id: 'hrv' | 'rhr' | 'breath' | 'temp';
  label: string;
  /** The 30-night band, e.g. `38–48` or `±0.3`; an em dash without one. */
  band: string;
};

const BASELINE_LABELS: Record<YouBaseline['id'], string> = {
  hrv: 'HRV',
  rhr: 'RHR',
  breath: 'Breath',
  temp: 'Temp',
};

/** A number without a trailing `.0`, as the app's band copy writes it. */
function number(value: number): string {
  const text = value.toFixed(1);
  return text.endsWith('.0') ? text.slice(0, -2) : text;
}

function band(low: number | null, high: number | null): string {
  return low === null || high === null ? '—' : `${number(low)}–${number(high)}`;
}

/** A band either side of zero reads as `±0.3`, as the app's temperature baseline does. */
function symmetricBand(low: number | null, high: number | null): string {
  if (low === null || high === null) return '—';
  if (low < 0 && high > 0 && Math.abs(low + high) < 0.000001) return `±${number(high)}`;
  return band(low, high);
}

/**
 * The latest night the dataset recorded, at or before the anchor. The You tab
 * reads the last complete night rather than the pending anchor morning, so
 * the bands survive a reload before the first sync.
 */
export function baselineNight(dataset: DemoDataset): string {
  const window = rangeDays(dataset, dataset.anchor, RECORD_DAYS + 1);
  const night = window.findLast((entry) => entry.sleep.main !== null);
  return night?.date ?? dataset.anchor;
}

/** The usual band of the last 30 nights for each overnight signal. */
export function youBaselines(dataset: DemoDataset): YouBaseline[] {
  const result = yourNormalView(dataset, baselineNight(dataset));
  if (result.status !== 'ok') {
    return (Object.keys(BASELINE_LABELS) as YouBaseline['id'][]).map((id) => ({
      id,
      label: BASELINE_LABELS[id],
      band: '—',
    }));
  }
  return result.value.signals.map((signal) => ({
    id: signal.id,
    label: BASELINE_LABELS[signal.id],
    band:
      signal.id === 'temp'
        ? symmetricBand(signal.low, signal.high)
        : band(signal.low, signal.high),
  }));
}

export type YouBestSleep = { minutes: number; score: number | null; date: string };
export type YouPeak = { score: number; date: string };
export type YouMaxLoad = { value: number; date: string };

export type YouRecords = {
  bestSleep: YouBestSleep | null;
  peak: YouPeak | null;
  maxLoad: YouMaxLoad | null;
  /** Days in the window holding at least one card value. */
  daysWithValues: number;
  window: number;
  activeDays: number;
  totalSteps: number;
};

function latestMax<T>(
  entries: readonly T[],
  value: (entry: T) => number | null,
): { entry: T; value: number } | null {
  let best: { entry: T; value: number } | null = null;
  for (const entry of entries) {
    const candidate = value(entry);
    if (candidate === null) continue;
    // The window is oldest first, so `>=` gives ties to the newest day.
    if (best === null || candidate >= best.value) best = { entry, value: candidate };
  }
  return best;
}

/** The last 30 days at a glance: best sleep, peak recovery, heaviest load and totals. */
export function youRecords(dataset: DemoDataset): YouRecords {
  const days = rangeDays(dataset, dataset.anchor, RECORD_DAYS);
  const asleep = (day: (typeof days)[number]) =>
    day.sleep.main ? asleepMinutes(day.sleep.main) : null;

  const bestSleep = latestMax(days, asleep);
  const peak = latestMax(days, (day) => day.readiness.score);
  const maxLoad = latestMax(days, (day) => day.trimp);
  const bestScore = bestSleep ? sleepScoreView(dataset, bestSleep.entry.date) : null;

  const daysWithValues = days.filter(
    (day) =>
      asleep(day) !== null ||
      day.readiness.score !== null ||
      day.trimp !== null ||
      day.steps !== null ||
      day.workouts.length + day.movement.length >= 1,
  ).length;

  return {
    bestSleep: bestSleep
      ? {
          minutes: bestSleep.value,
          score: bestScore?.status === 'ok' ? bestScore.value.score : null,
          date: bestSleep.entry.date,
        }
      : null,
    peak: peak ? { score: peak.value, date: peak.entry.date } : null,
    maxLoad: maxLoad ? { value: maxLoad.value, date: maxLoad.entry.date } : null,
    daysWithValues,
    window: RECORD_DAYS,
    activeDays: days.filter((day) => day.workouts.length + day.movement.length >= 1).length,
    totalSteps: days.reduce((total, day) => total + (day.steps ?? 0), 0),
  };
}
