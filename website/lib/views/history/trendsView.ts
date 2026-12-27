/**
 * The fifteen Trends metrics over Day, W, M, 6M and Y.
 *
 * The Day frame shows the app's intraday series where the dataset has one
 * (heart rate) and the day's single value otherwise. W and M draw one point per
 * day ending on the selected day. 6M folds the last 180 days into the app's
 * twelve fifteen-day buckets. Y draws 52 weekly averages ending on the
 * selected day; the oldest bucket absorbs the extra day, so the window covers
 * exactly 365 days. A bucket with no reading stays null; only existing days
 * are drawn.
 */

import { sleepScoreView } from '../day';
import { nightVitalsView } from '@/lib/views/day/night-vitals';
import { isoAt } from '@shared/lib/dates';
import type { DemoDataset, DemoDay } from '@shared/lib/demo/types';
import type { SeriesPoint, ViewResult } from '@shared/lib/views/types';
import type { MetricBand } from './types';
import {
  dayIndexOf,
  heartRateStats,
  isStrapOff,
  meanOf,
  viewValue,
} from './derive';

export type TrendMetricId =
  | 'recovery'
  | 'sleep'
  | 'stress'
  | 'hrv'
  | 'rhr'
  | 'heartRate'
  | 'spo2'
  | 'breath'
  | 'temp'
  | 'load'
  | 'calories'
  | 'avgHr'
  | 'efficiency'
  | 'sleepHrs'
  | 'inBed';

export type TrendPeriodId = 'day' | 'week' | 'month' | 'sixMonths' | 'year';

export type TrendMetricDefinition = {
  id: TrendMetricId;
  label: string;
  unit: string;
};

export type TrendPeriodDefinition = {
  id: TrendPeriodId;
  /** The tab label the app draws. */
  label: 'Day' | 'W' | 'M' | '6M' | 'Y';
  name: 'Day' | 'Week' | 'Month' | '6 months' | 'Year';
  days: number;
};

/** The app's fifteen Trends rows, in its order. */
export const TREND_METRICS: readonly TrendMetricDefinition[] = [
  { id: 'recovery', label: 'Recovery', unit: '%' },
  { id: 'sleep', label: 'Sleep', unit: '' },
  { id: 'stress', label: 'Stress', unit: '' },
  { id: 'hrv', label: 'HRV', unit: 'ms' },
  { id: 'rhr', label: 'RHR', unit: 'bpm' },
  { id: 'heartRate', label: 'Heart rate', unit: 'bpm' },
  { id: 'spo2', label: 'SpO2', unit: '%' },
  { id: 'breath', label: 'Breath', unit: 'br/min' },
  { id: 'temp', label: 'Temp', unit: '°C' },
  { id: 'load', label: 'Load', unit: '' },
  { id: 'calories', label: 'Calories', unit: 'kcal' },
  { id: 'avgHr', label: 'Avg HR', unit: 'bpm' },
  { id: 'efficiency', label: 'Efficiency', unit: '%' },
  { id: 'sleepHrs', label: 'Sleep hrs', unit: 'h' },
  { id: 'inBed', label: 'In bed', unit: 'h' },
];

/** The app's period tabs, in its order. */
export const TREND_PERIODS: readonly TrendPeriodDefinition[] = [
  { id: 'day', label: 'Day', name: 'Day', days: 1 },
  { id: 'week', label: 'W', name: 'Week', days: 7 },
  { id: 'month', label: 'M', name: 'Month', days: 30 },
  { id: 'sixMonths', label: '6M', name: '6 months', days: 180 },
  { id: 'year', label: 'Y', name: 'Year', days: 365 },
];

/** The periods available for this measurement in the Android app. */
export function supportsPeriod(metric: TrendMetricId, period: TrendPeriodId): boolean {
  if (period === 'day') return true;
  if (period === 'year') {
    return metric === 'recovery' || metric === 'sleep' || metric === 'stress' || metric === 'hrv' || metric === 'rhr';
  }
  return metric !== 'heartRate' && metric !== 'avgHr' && metric !== 'efficiency';
}

export type TrendSummary = {
  average: number | null;
  min: number | null;
  max: number | null;
  /** The selected day's own value, as the app's TODAY chip. */
  today: number | null;
  /** Readings summarised: days for W, M and 6M, buckets for Y. */
  withData: number;
  /** Existing days in the window. */
  days: number;
};

export type TrendBandCounts = { good: number; fair: number; low: number };

export type TrendsValue = {
  metric: TrendMetricId;
  label: string;
  unit: string;
  period: TrendPeriodId;
  /** First existing day in the window. */
  from: string;
  /** The selected day. */
  to: string;
  /** The requested window length, 1 to 365. */
  windowDays: number;
  /**
   * Day keys for W and M, bucket start days for 6M and Y, and ISO timestamps
   * for a heart-rate Day.
   */
  points: SeriesPoint[];
  summary: TrendSummary;
  band: MetricBand | null;
  /** Only for Temp, Load, Calories, Sleep hrs and In bed. */
  bandCounts: TrendBandCounts | null;
};

const BANDED_METRICS: Partial<Record<TrendMetricId, true>> = {
  temp: true,
  load: true,
  calories: true,
  sleepHrs: true,
  inBed: true,
};

/** The app's trend bands for the five banded metrics. */
export function trendBandFor(metric: TrendMetricId, value: number): MetricBand | null {
  switch (metric) {
    case 'temp':
      if (Math.abs(value) <= 0.5) return 'good';
      return value > 0 ? 'fair' : 'low';
    case 'load':
      if (value >= 14) return 'good';
      return value >= 7 ? 'fair' : 'low';
    case 'calories':
      if (value >= 500) return 'good';
      return value >= 300 ? 'fair' : 'low';
    case 'sleepHrs':
    case 'inBed':
      if (value >= 8) return 'good';
      return value >= 7 ? 'fair' : 'low';
    default:
      return null;
  }
}

/** The metric's daily value, or null when the day has no reading for it. */
function metricValue(dataset: DemoDataset, index: number, metric: TrendMetricId): number | null {
  const day = dataset.days[index];
  if (!day || isStrapOff(day)) return null;
  return dayValue(dataset, day, metric);
}

function dayValue(
  dataset: DemoDataset,
  day: DemoDay,
  metric: TrendMetricId,
): number | null {
  switch (metric) {
    case 'recovery':
      return day.readiness.score;
    case 'sleep':
      return viewValue(sleepScoreView(dataset, day.date), (value) => value.score);
    case 'stress':
      return day.stress?.average ?? null;
    case 'hrv':
      return day.hrv;
    case 'rhr':
      return viewValue(nightVitalsView(dataset, day.date), (value) => value.restingHr);
    case 'heartRate':
      return heartRateStats(day)?.latest ?? null;
    case 'spo2':
      return day.spo2.value;
    case 'breath':
      return day.respiration;
    case 'temp':
      return day.skinTemperature.deviation;
    case 'load':
      return day.trimp;
    case 'calories':
      return day.workoutCalories;
    case 'avgHr':
      return heartRateStats(day)?.average ?? null;
    case 'efficiency':
      return day.sleep.main?.efficiency ?? null;
    case 'sleepHrs': {
      const main = day.sleep.main;
      return main ? (main.timeInBed - main.stages.wake) / 60 : null;
    }
    case 'inBed': {
      const main = day.sleep.main;
      return main ? main.timeInBed / 60 : null;
    }
  }
}

/** The Day frame's points: the intraday heart-rate series or the single value. */
function dayPoints(dataset: DemoDataset, index: number, metric: TrendMetricId): SeriesPoint[] | null {
  const day = dataset.days[index];
  if (!day) return null;
  if (metric === 'heartRate' || metric === 'avgHr') {
    const series = day.heartRate;
    if (!series || series.values.length === 0) return null;
    return series.values.map((value, position) => ({
      date: isoAt(day.date, series.offsets[position] ?? position * 5),
      value,
    }));
  }
  const value = dayValue(dataset, day, metric);
  return value === null ? null : [{ date: day.date, value }];
}

function summarize(values: readonly number[], today: number | null, days: number): TrendSummary {
  let min: number | null = null;
  let max: number | null = null;
  for (const value of values) {
    if (min === null || value < min) min = value;
    if (max === null || value > max) max = value;
  }
  return {
    average: meanOf(values),
    min,
    max,
    today,
    withData: values.length,
    days,
  };
}

function bandCountsFor(
  dataset: DemoDataset,
  start: number,
  end: number,
  metric: TrendMetricId,
): TrendBandCounts | null {
  if (!BANDED_METRICS[metric]) return null;
  const counts: TrendBandCounts = { good: 0, fair: 0, low: 0 };
  for (let index = start; index <= end; index += 1) {
    const day = dataset.days[index];
    if (!day || isStrapOff(day)) continue;
    let value = dayValue(dataset, day, metric);
    if (value === null) {
      if (metric === 'load' || metric === 'calories') value = 0;
      else continue;
    }
    const band = trendBandFor(metric, value);
    if (band) counts[band] += 1;
  }
  return counts;
}

/** One bucket's mean of the days that carry a value; null when none do. */
function bucketPoint(
  dataset: DemoDataset,
  start: number,
  end: number,
  metric: TrendMetricId,
): SeriesPoint | null {
  const values: number[] = [];
  for (let index = start; index <= end; index += 1) {
    const value = metricValue(dataset, index, metric);
    if (value !== null) values.push(value);
  }
  const date = dataset.days[start]?.date;
  return date ? { date, value: meanOf(values) } : null;
}

/** Fixed-size buckets ending on the selected day, oldest first. */
function fixedBuckets(
  dataset: DemoDataset,
  start: number,
  end: number,
  metric: TrendMetricId,
  size: number,
): SeriesPoint[] {
  const points: SeriesPoint[] = [];
  let bucketEnd = end;
  while (bucketEnd >= start) {
    const bucketStart = Math.max(start, bucketEnd - size + 1);
    const point = bucketPoint(dataset, bucketStart, bucketEnd, metric);
    if (point) points.unshift(point);
    bucketEnd = bucketStart - 1;
  }
  return points;
}

/**
 * The app's weekly averages ending on the selected day. Fifty-one buckets span
 * seven days and the oldest takes the remaining 1 to 8 days, so a full
 * 365-day window has 52 points and its first bucket is eight days. A shorter
 * history has fewer points, with the oldest bucket partial.
 */
function yearWeeklyPoints(
  dataset: DemoDataset,
  start: number,
  end: number,
  metric: TrendMetricId,
): SeriesPoint[] {
  const points: SeriesPoint[] = [];
  let bucketEnd = end;
  while (bucketEnd >= start && points.length < 51) {
    const bucketStart = Math.max(start, bucketEnd - 6);
    const point = bucketPoint(dataset, bucketStart, bucketEnd, metric);
    if (point) points.unshift(point);
    bucketEnd = bucketStart - 1;
  }
  if (bucketEnd >= start) {
    const point = bucketPoint(dataset, start, bucketEnd, metric);
    if (point) points.unshift(point);
  }
  return points;
}

export function trendsView(
  dataset: DemoDataset,
  day: string,
  metric: TrendMetricId,
  period: TrendPeriodId,
): ViewResult<TrendsValue> {
  const endIndex = dayIndexOf(dataset, day);
  const endDay = endIndex < 0 ? null : dataset.days[endIndex];
  if (!endDay || isStrapOff(endDay)) return { status: 'no_data' };
  const definition = TREND_METRICS.find((entry) => entry.id === metric);
  const selectedPeriod = TREND_PERIODS.find((entry) => entry.id === period);
  if (!definition || !selectedPeriod || !supportsPeriod(metric, period)) return { status: 'no_data' };

  if (period === 'day') {
    const points = dayPoints(dataset, endIndex, metric);
    if (!points) return { status: 'no_data' };
    const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
    const dayAverage = meanOf(values);
    const today =
      metric === 'avgHr'
        ? dayAverage
        : metric === 'heartRate'
          ? (values[values.length - 1] ?? null)
          : (values[0] ?? null);
    const summary = summarize(values, today, 1);
    return {
      status: 'ok',
      value: {
        metric,
        label: definition.label,
        unit: definition.unit,
        period,
        from: day,
        to: day,
        windowDays: 1,
        points,
        summary,
        band: summary.today === null ? null : trendBandFor(metric, summary.today),
        bandCounts: bandCountsFor(dataset, endIndex, endIndex, metric),
      },
    };
  }

  const startIndex = Math.max(0, endIndex - selectedPeriod.days + 1);
  const values: number[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    const value = metricValue(dataset, index, metric);
    if (value !== null) values.push(value);
  }
  if (values.length === 0) return { status: 'no_data' };

  const dailyPoints: SeriesPoint[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    dailyPoints.push({
      date: dataset.days[index]?.date ?? '',
      value: metricValue(dataset, index, metric),
    });
  }
  const points =
    period === 'sixMonths'
      ? fixedBuckets(dataset, startIndex, endIndex, metric, 15)
      : period === 'year'
        ? yearWeeklyPoints(dataset, startIndex, endIndex, metric)
        : dailyPoints;
  const today = metricValue(dataset, endIndex, metric);
  /*
   * W, M and 6M summarise their daily values, as the app's range frames do.
   * Y summarises its weekly averages, as the app's year frame does.
   */
  const summaryValues =
    period === 'year'
      ? points.flatMap((point) => (point.value === null ? [] : [point.value]))
      : values;

  return {
    status: 'ok',
    value: {
      metric,
      label: definition.label,
      unit: definition.unit,
      period,
      from: dataset.days[startIndex]?.date ?? day,
      to: day,
      windowDays: selectedPeriod.days,
      points,
      summary: summarize(summaryValues, today, endIndex - startIndex + 1),
      band: today === null ? null : trendBandFor(metric, today),
      bandCounts: bandCountsFor(dataset, startIndex, endIndex, metric),
    },
  };
}
