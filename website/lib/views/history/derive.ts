/**
 * Deterministic helpers shared by the history views.
 *
 * Where the demo dataset stores no value at all and no day view exists
 * (disturbances, whole-day calories, the VO2 estimate), the view derives it
 * from the day's index in the dataset and a fixed salt, never from the anchor
 * date. Values built from stored measurements use those measurements.
 * Shifting the anchor therefore shifts dates only, exactly as it does for the
 * dataset.
 */

import { dayToLocalDate } from '@shared/lib/demo/dates';
import { hashSeed, mulberry32 } from '@shared/lib/demo/rng';
import type { DemoDataset, DemoDay } from '@shared/lib/demo/types';
import type { ViewResult } from '@shared/lib/views/types';

/** Fixed part of every derivation hash; the salt distinguishes metrics. */
const HASH_SALT = 0x48454c49;

/** Position of `day` in the dataset, or -1 when the day is outside the year. */
export function dayIndexOf(dataset: DemoDataset, day: string): number {
  return dataset.days.findIndex((entry) => entry.date === day);
}

/** A strap-off day: the dataset stores no measurement of any kind. */
export function isStrapOff(day: DemoDay): boolean {
  return day.readiness.status === 'no_data';
}

/** True when a day recorded wear, so it can count towards a coverage window. */
export function hasWear(day: DemoDay): boolean {
  return !isStrapOff(day) && (day.steps !== null || day.heartRate !== null || day.sleep.main !== null);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

/** Mean of the values, or null for an empty list. */
export function meanOf(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  let sum = 0;
  for (const value of values) sum += value;
  return sum / values.length;
}

/** Uniform draw in [0, 1) from the day index and a fixed salt. */
export function derivedUnit(index: number, salt: number): number {
  return mulberry32(hashSeed(HASH_SALT, salt, index))();
}

export function derivedBetween(
  index: number,
  salt: number,
  min: number,
  max: number,
): number {
  return min + derivedUnit(index, salt) * (max - min);
}

export function derivedInt(
  index: number,
  salt: number,
  min: number,
  max: number,
): number {
  return Math.round(derivedBetween(index, salt, min, max));
}

export function derivedTenths(
  index: number,
  salt: number,
  min: number,
  max: number,
): number {
  return roundTo(derivedBetween(index, salt, min, max), 1);
}

export type HeartRateStats = {
  latest: number;
  average: number;
  min: number;
  max: number;
  count: number;
};

/** Summary of a day's continuous heart-rate series, or null without one. */
export function heartRateStats(day: DemoDay): HeartRateStats | null {
  const values = day.heartRate?.values;
  if (!values || values.length === 0) return null;
  let sum = 0;
  let min = values[0] ?? 0;
  let max = min;
  for (const value of values) {
    sum += value;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return {
    latest: values[values.length - 1] ?? max,
    average: sum / values.length,
    min,
    max,
    count: values.length,
  };
}

/** Read one field from a view that is `ok`, or null for a gap. */
export function viewValue<T, R>(
  result: ViewResult<T>,
  read: (value: T) => R | null,
): R | null {
  return result.status === 'ok' ? read(result.value) : null;
}

/** Monday of the week holding `day`. */
export function weekStartOf(day: string): string {
  const date = dayToLocalDate(day);
  const offset = (date.getDay() + 6) % 7;
  if (offset === 0) return day;
  const start = new Date(date.getTime());
  start.setDate(start.getDate() - offset);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
}

const CLOCK_PATTERN = /T(\d{2}):(\d{2})/;

/** Minutes after midnight of an ISO timestamp's wall clock, or null. */
export function clockMinutesOf(iso: string): number | null {
  const match = CLOCK_PATTERN.exec(iso);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** `HH:mm` for minutes after midnight. */
export function formatClock(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour = String(Math.floor(normalized / 60)).padStart(2, '0');
  const minute = String(normalized % 60).padStart(2, '0');
  return `${hour}:${minute}`;
}

/** Shortest distance between two clock times, in minutes. */
export function clockDistance(a: number, b: number): number {
  const direct = Math.abs(a - b);
  return Math.min(direct, 1440 - direct);
}

/** Mean clock time across midnight, rounded to the nearest minute. */
export function circularMean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  let x = 0;
  let y = 0;
  for (const value of values) {
    const angle = (value / 1440) * Math.PI * 2;
    x += Math.cos(angle);
    y += Math.sin(angle);
  }
  if (x === 0 && y === 0) return values[0] ?? 0;
  let angle = Math.atan2(y, x);
  if (angle < 0) angle += Math.PI * 2;
  return Math.round((angle / (Math.PI * 2)) * 1440) % 1440;
}
