/**
 * The All metrics list: the app's five groups and twenty-two rows for one day,
 * each with its value, unit and presentation band.
 *
 * Day values come from `../day` so the list and each detail screen show the
 * same number. VO2 max, regularity, disturbances and whole-day calories have
 * no day view: the first two come from this history package, and the other two
 * are derived from the day index and a fixed salt. A strap-off day has no list
 * at all, and a value the day does not carry is null rather than zero.
 */

import {
  activeMinutesView,
  distanceView,
  energyView,
  floorsView,
  heartPointsView,
  onYourFeetView,
  recoveryTimeView,
  sleepScoreView,
} from '../day';
import { nightVitalsView } from '@/lib/views/day/night-vitals';
import type { DemoDataset, DemoDay } from '@shared/lib/demo/types';
import { readinessBandFor } from '@shared/lib/health/rules';
import type { ViewResult } from '@shared/lib/views/types';
import type { MetricBand } from './types';
import {
  dayIndexOf,
  derivedInt,
  derivedTenths,
  heartRateStats,
  isStrapOff,
  roundTo,
  viewValue,
} from './derive';
import { regularityView } from './regularityView';
import { vo2MaxView } from './vo2MaxView';

export type AllMetricGroupId = 'recovery' | 'sleep' | 'activity' | 'heart' | 'body';

export type AllMetricId =
  | 'recovery'
  | 'energy'
  | 'recoveryTime'
  | 'vo2Max'
  | 'sleep'
  | 'regularity'
  | 'disturbances'
  | 'steps'
  | 'heartPoints'
  | 'calories'
  | 'load'
  | 'activeMinutes'
  | 'distance'
  | 'floors'
  | 'onYourFeet'
  | 'heartRate'
  | 'restingHr'
  | 'hrv'
  | 'spo2'
  | 'skinTemp'
  | 'breath'
  | 'stress';

export type AllMetricRow = {
  id: AllMetricId;
  group: AllMetricGroupId;
  label: string;
  unit: string;
  value: number | null;
  /** The value as the app's list formats it; null when the day has none. */
  display: string | null;
  band: MetricBand | null;
};

export type AllMetricGroup = {
  id: AllMetricGroupId;
  label: string;
  caption: string;
  rows: AllMetricRow[];
};

export type AllMetricsValue = {
  day: string;
  /** Every row in the app's order. */
  rows: AllMetricRow[];
  groups: AllMetricGroup[];
};

const STEP_FORMAT = new Intl.NumberFormat('en-US');

const GROUP_ROWS: readonly { id: AllMetricGroupId; label: string; rows: readonly AllMetricId[] }[] = [
  {
    id: 'recovery',
    label: 'Recovery',
    rows: ['recovery', 'energy', 'recoveryTime', 'vo2Max'],
  },
  { id: 'sleep', label: 'Sleep', rows: ['sleep', 'regularity', 'disturbances'] },
  {
    id: 'activity',
    label: 'Activity',
    rows: [
      'steps',
      'heartPoints',
      'calories',
      'load',
      'activeMinutes',
      'distance',
      'floors',
      'onYourFeet',
    ],
  },
  { id: 'heart', label: 'Heart', rows: ['heartRate', 'restingHr', 'hrv'] },
  { id: 'body', label: 'Body', rows: ['spo2', 'skinTemp', 'breath', 'stress'] },
];

const LABELS: Record<AllMetricId, string> = {
  recovery: 'Recovery',
  energy: 'Energy',
  recoveryTime: 'Recovery time',
  vo2Max: 'VO2 max',
  sleep: 'Sleep',
  regularity: 'Regularity',
  disturbances: 'Disturbances',
  steps: 'Steps',
  heartPoints: 'Heart points',
  calories: 'Calories',
  load: 'Load',
  activeMinutes: 'Active min',
  distance: 'Distance',
  floors: 'Floors',
  onYourFeet: 'On your feet',
  heartRate: 'Heart rate',
  restingHr: 'Resting HR',
  hrv: 'HRV',
  spo2: 'SpO2',
  skinTemp: 'Skin temp',
  breath: 'Breath',
  stress: 'Stress',
};

const UNITS: Record<AllMetricId, string> = {
  recovery: '',
  energy: '%',
  recoveryTime: 'h',
  vo2Max: '',
  sleep: '',
  regularity: '',
  disturbances: '/h',
  steps: '',
  heartPoints: '',
  calories: 'kcal',
  load: '',
  activeMinutes: 'min',
  distance: 'km',
  floors: '',
  onYourFeet: 'min',
  heartRate: 'bpm',
  restingHr: 'bpm',
  hrv: 'ms',
  spo2: '%',
  skinTemp: '°',
  breath: 'rpm',
  stress: '',
};

/** The app's presentation band for one value. */
export function allMetricBandFor(id: AllMetricId, value: number): MetricBand {
  switch (id) {
    case 'recovery':
      return readinessBandFor(value);
    case 'energy':
      return higherIsBetter(value, 80, 40);
    case 'recoveryTime':
      if (value <= 0) return 'good';
      return value <= 24 ? 'fair' : 'low';
    case 'vo2Max':
      return higherIsBetter(value, 40, 30);
    case 'sleep':
      return higherIsBetter(value, 80, 60);
    case 'regularity':
      return higherIsBetter(value, 80, 60);
    case 'disturbances':
      return lowerIsBetter(value, 5, 10);
    case 'steps':
      return higherIsBetter(value, 8000, 4000);
    case 'heartPoints':
      return higherIsBetter(value, 40, 20);
    case 'calories':
      return higherIsBetter(value, 2000, 1000);
    case 'load':
      return higherIsBetter(value, 14, 7);
    case 'activeMinutes':
      return higherIsBetter(value, 30, 15);
    case 'distance':
      return higherIsBetter(value, 5, 2);
    case 'floors':
      return higherIsBetter(value, 10, 5);
    case 'onYourFeet':
      return higherIsBetter(value, 480, 180);
    case 'heartRate':
      return inRange(value, 50, 100);
    case 'restingHr':
      return inRange(value, 50, 60);
    case 'hrv':
      return higherIsBetter(value, 50, 30);
    case 'spo2':
      return higherIsBetter(value, 95, 90);
    case 'skinTemp':
      return lowerIsBetter(Math.abs(value), 0.5, 1);
    case 'breath':
      return inRange(value, 12, 16);
    case 'stress':
      return lowerIsBetter(value, 40, 70);
  }
}

function higherIsBetter(value: number, good: number, fair: number): MetricBand {
  if (value >= good) return 'good';
  return value >= fair ? 'fair' : 'low';
}

function lowerIsBetter(value: number, good: number, fair: number): MetricBand {
  if (value <= good) return 'good';
  return value <= fair ? 'fair' : 'low';
}

function inRange(value: number, low: number, high: number): MetricBand {
  return value >= low && value <= high ? 'good' : 'fair';
}

function decimalText(value: number): string {
  const rounded = roundTo(value, 1);
  return Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1);
}

function signedText(value: number): string {
  const text = decimalText(Math.abs(value));
  return value < 0 ? `-${text}` : `+${text}`;
}

function onFeetText(minutes: number): string {
  const whole = Math.round(minutes);
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours === 0) return `${rest}`;
  return `${hours} h ${String(rest).padStart(2, '0')}`;
}

function displayFor(id: AllMetricId, value: number): string {
  switch (id) {
    case 'skinTemp':
      return signedText(value);
    case 'onYourFeet':
      return onFeetText(value);
    case 'vo2Max':
    case 'load':
    case 'distance':
    case 'disturbances':
    case 'restingHr':
    case 'hrv':
    case 'spo2':
    case 'breath':
    case 'stress':
      return decimalText(value);
    default:
      return STEP_FORMAT.format(Math.round(value));
  }
}

type AllMetricDayValues = {
  energy: number | null;
  recoveryTime: number | null;
  sleep: number | null;
  heartPoints: number | null;
  activeMinutes: number | null;
  distance: number | null;
  floors: number | null;
  onYourFeet: number | null;
  restingHr: number | null;
};

/** The metric's value for one day, before banding and formatting. */
function metricValue(
  index: number,
  day: DemoDay,
  id: AllMetricId,
  dayValues: AllMetricDayValues,
  regularityIndex: number | null,
  vo2Value: number | null,
): number | null {
  switch (id) {
    case 'recovery':
      return day.readiness.score;
    case 'energy':
      return dayValues.energy;
    case 'recoveryTime':
      return dayValues.recoveryTime;
    case 'vo2Max':
      return vo2Value;
    case 'sleep':
      return dayValues.sleep;
    case 'regularity':
      return regularityIndex;
    case 'disturbances':
      return derivedTenths(index, 0x44495354, 0.2, 9.5);
    case 'steps':
      return day.steps;
    case 'heartPoints':
      return dayValues.heartPoints;
    case 'calories':
      return derivedInt(index, 0x43414c4f, 1500, 2900);
    case 'load':
      return day.trimp;
    case 'activeMinutes':
      return dayValues.activeMinutes;
    case 'distance':
      return dayValues.distance;
    case 'floors':
      return dayValues.floors;
    case 'onYourFeet':
      return dayValues.onYourFeet;
    case 'heartRate':
      return heartRateStats(day)?.latest ?? null;
    case 'restingHr':
      return dayValues.restingHr;
    case 'hrv':
      return day.hrv;
    case 'spo2':
      return day.spo2.value;
    case 'skinTemp':
      return day.skinTemperature.deviation;
    case 'breath':
      return day.respiration;
    case 'stress':
      return day.stress?.average ?? null;
  }
}

export function allMetricsView(
  dataset: DemoDataset,
  day: string,
): ViewResult<AllMetricsValue> {
  const index = dayIndexOf(dataset, day);
  const entry = index < 0 ? null : dataset.days[index];
  if (!entry || isStrapOff(entry)) return { status: 'no_data' };

  const regularity = regularityView(dataset, day, 7);
  const regularityIndex = regularity.status === 'ok' ? regularity.value.index : null;
  const vo2 = vo2MaxView(dataset, day);
  const vo2Value = vo2.status === 'ok' ? vo2.value.value : null;
  const dayValues: AllMetricDayValues = {
    energy: viewValue(energyView(dataset, day), (value) => value.now),
    recoveryTime: viewValue(recoveryTimeView(dataset, day), (value) => value.hoursLeft),
    sleep: viewValue(sleepScoreView(dataset, day), (value) => value.score),
    heartPoints: viewValue(heartPointsView(dataset, day), (value) => value.points),
    activeMinutes: viewValue(activeMinutesView(dataset, day), (value) => value.total),
    distance: viewValue(distanceView(dataset, day), (value) => value.km),
    floors: viewValue(floorsView(dataset, day), (value) => value.total),
    onYourFeet: viewValue(onYourFeetView(dataset, day), (value) => value.onFeetMin),
    restingHr: viewValue(nightVitalsView(dataset, day), (value) => value.restingHr),
  };

  const groups: AllMetricGroup[] = GROUP_ROWS.map((group) => ({
    id: group.id,
    label: group.label,
    caption: group.label.toUpperCase(),
    rows: group.rows.map((id) => {
      const value = metricValue(index, entry, id, dayValues, regularityIndex, vo2Value);
      return {
        id,
        group: group.id,
        label: LABELS[id],
        unit: UNITS[id],
        value,
        display: value === null ? null : displayFor(id, value),
        band: value === null ? null : allMetricBandFor(id, value),
      };
    }),
  }));

  return {
    status: 'ok',
    value: { day, rows: groups.flatMap((group) => group.rows), groups },
  };
}
