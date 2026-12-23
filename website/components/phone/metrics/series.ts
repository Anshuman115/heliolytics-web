import { addDays, type DemoDataset } from '@shared/lib/demo';
import {
  allMetricsView,
  habitAgeView,
  yourNormalView,
  type AllMetricId,
  type MetricBand,
} from '@/lib/views';

/** One day of a metric's 30-day strip; `exists` is false before the dataset starts. */
export type MetricPoint = {
  date: string;
  value: number | null;
  band: MetricBand | null;
  exists: boolean;
};

export const STRIP_DAYS = 30;

/** The 30 dates ending on `day`, oldest first. */
function datesEndingOn(day: string, count: number): string[] {
  return Array.from({ length: count }, (_, offset) => addDays(day, offset - count + 1));
}

/**
 * A metric row over the last 30 days. Values and bands come from
 * `allMetricsView`, so a page and the All metrics list never disagree; a day
 * the view cannot read stays a gap, never a zero.
 */
export function metricPoints(
  dataset: DemoDataset,
  day: string,
  id: AllMetricId,
  count = STRIP_DAYS,
): MetricPoint[] {
  return datesEndingOn(day, count).map((date) => {
    const view = allMetricsView(dataset, date);
    if (view.status !== 'ok') return { date, value: null, band: null, exists: false };
    const row = view.value.rows.find((entry) => entry.id === id);
    return { date, value: row?.value ?? null, band: row?.band ?? null, exists: true };
  });
}

/** The days the in-range count of Your normal is drawn over. */
export function yourNormalPoints(
  dataset: DemoDataset,
  day: string,
  count = STRIP_DAYS,
): MetricPoint[] {
  return datesEndingOn(day, count).map((date) => {
    const view = yourNormalView(dataset, date);
    if (view.status !== 'ok') return { date, value: null, band: null, exists: false };
    const inRange = view.value.signals.filter((signal) => signal.zone === 'normal').length;
    return { date, value: inRange, band: null, exists: true };
  });
}

/** The weekly Habit Age over the last 30 days; only a week with an estimate has a value. */
export function habitAgePoints(
  dataset: DemoDataset,
  day: string,
  count = STRIP_DAYS,
): MetricPoint[] {
  return datesEndingOn(day, count).map((date) => {
    const view = habitAgeView(dataset, date);
    if (view.status === 'no_data') return { date, value: null, band: null, exists: false };
    if (view.status === 'insufficient') return { date, value: null, band: null, exists: true };
    return { date, value: view.value.age, band: null, exists: true };
  });
}
