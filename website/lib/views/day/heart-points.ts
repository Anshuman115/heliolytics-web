/**
 * Heart points: the day's points and the rolling seven-day total against the
 * app's weekly aim of 100. A workout minute is a point, doubled when its
 * average heart rate is vigorous; every 250 steps are a walking point.
 */
import type { DemoDataset, DemoDay } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex, strapOff } from '@shared/lib/views/day/helpers';

export const HEART_POINTS_AIM = 100;
const VIGOROUS_HR = 140;
const STEPS_PER_WALKING_POINT = 250;
const WINDOW_DAYS = 7;

export type HeartPointSource = {
  kind: 'workout' | 'walking';
  label: string;
  points: number;
};

export type HeartPointsDayTotal = {
  date: string;
  points: number;
};

export type HeartPointsDay = {
  points: number;
  total7: number;
  aim: number;
  aimMet: boolean;
  /** Points still needed for the aim; null once it is met. */
  remaining: number | null;
  days7: HeartPointsDayTotal[];
  sources: HeartPointSource[];
};

type PointsOfDay = { points: number; sources: HeartPointSource[] };

function pointsOfDay(day: DemoDay): PointsOfDay | null {
  if (day.steps === null) return null;
  const sources: HeartPointSource[] = [];
  for (const workout of day.workouts) {
    const points = Math.round(workout.durationMin * (workout.hr.avg >= VIGOROUS_HR ? 2 : 1));
    if (points > 0) sources.push({ kind: 'workout', label: workout.sport, points });
  }
  const walking = Math.round(day.steps / STEPS_PER_WALKING_POINT);
  if (walking > 0) sources.push({ kind: 'walking', label: 'Walking', points: walking });
  return { points: sources.reduce((sum, source) => sum + source.points, 0), sources };
}

export function heartPointsView(dataset: DemoDataset, day: string): ViewResult<HeartPointsDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || strapOff(record)) return { status: 'no_data' };
  if (index + 1 < WINDOW_DAYS) {
    return { status: 'insufficient', needed: WINDOW_DAYS, have: index + 1 };
  }

  const window = dataset.days.slice(index - WINDOW_DAYS + 1, index + 1);
  const days7: HeartPointsDayTotal[] = [];
  for (const entry of window) {
    const points = pointsOfDay(entry);
    if (!points) return { status: 'no_data' };
    days7.push({ date: entry.date, points: points.points });
  }

  const current = pointsOfDay(record);
  if (!current) return { status: 'no_data' };
  const total7 = days7.reduce((sum, entry) => sum + entry.points, 0);
  const aimMet = total7 >= HEART_POINTS_AIM;

  return {
    status: 'ok',
    value: {
      points: current.points,
      total7,
      aim: HEART_POINTS_AIM,
      aimMet,
      remaining: aimMet ? null : HEART_POINTS_AIM - total7,
      days7,
      sources: current.sources,
    },
  };
}
