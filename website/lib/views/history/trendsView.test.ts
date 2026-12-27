import { describe, expect, it } from 'vitest';
import { addDays, buildDemo, DEMO_SEED, diffDays } from '@shared/lib/demo';
import {
  TREND_METRICS,
  TREND_PERIODS,
  trendBandFor,
  trendsView,
} from './index';

const ANCHOR = '2026-12-20';
const { pre, post } = buildDemo({ seed: DEMO_SEED, anchor: ANCHOR });
const gapDay = post.days.find((day) => day.readiness.status === 'no_data');
if (!gapDay) throw new Error('Demo dataset is missing a strap-off day');

const NORMAL = post.days[350];
if (!NORMAL) throw new Error('Missing normal day');

describe('trend metric and period tables', () => {
  it('lists the fifteen metrics in the app order', () => {
    expect(TREND_METRICS.map((metric) => metric.id)).toEqual([
      'recovery',
      'sleep',
      'stress',
      'hrv',
      'rhr',
      'heartRate',
      'spo2',
      'breath',
      'temp',
      'load',
      'calories',
      'avgHr',
      'efficiency',
      'sleepHrs',
      'inBed',
    ]);
    expect(TREND_METRICS.map((metric) => metric.label)).toContain('Avg HR');
  });

  it('lists Day, W, M, 6M and Y with their day counts', () => {
    expect(TREND_PERIODS.map((period) => period.label)).toEqual([
      'Day',
      'W',
      'M',
      '6M',
      'Y',
    ]);
    expect(TREND_PERIODS.map((period) => period.days)).toEqual([
      1, 7, 30, 180, 365,
    ]);
  });
});

describe('trendsView windows', () => {
  it('returns only periods the app supports, even when the sample data covers a year', () => {
    for (const metric of TREND_METRICS) {
      for (const period of TREND_PERIODS) {
        const result = trendsView(post, NORMAL.date, metric.id, period.id);
        const dayOnly = ['heartRate', 'avgHr', 'efficiency'].includes(metric.id);
        const hasYear = ['recovery', 'sleep', 'stress', 'hrv', 'rhr'].includes(metric.id);
        if ((dayOnly && period.id !== 'day') || (period.id === 'year' && !hasYear)) {
          expect(result, `${metric.id}/${period.id}`).toEqual({ status: 'no_data' });
          continue;
        }
        expect(result.status, `${metric.id}/${period.id}`).toBe('ok');
        if (result.status !== 'ok') continue;
        expect(result.value.label).toBe(metric.label);
        expect(result.value.unit).toBe(metric.unit);
        expect(result.value.to).toBe(NORMAL.date);
        expect(result.value.points.length).toBeGreaterThan(0);
      }
    }
  });

  it('covers exactly 365 days over 52 weekly averages on the anchor day', () => {
    const result = trendsView(post, ANCHOR, 'recovery', 'year');
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.value.windowDays).toBe(365);
    expect(diffDays(result.value.to, result.value.from)).toBe(364);
    expect(result.value.points).toHaveLength(52);
    expect(result.value.points[0]?.date).toBe(post.days[0]?.date);
    expect(result.value.points.at(-1)?.date).toBe(addDays(ANCHOR, -6));
    /*
     * Fifty-one buckets are seven days and the oldest is eight, so the first
     * start is day - 364 and the last end is the selected day.
     */
    expect(diffDays(ANCHOR, result.value.points[0]?.date ?? '') + 1).toBe(365);
  });

  it('shows one weekly point per existing week when the year is short', () => {
    const year = trendsView(post, NORMAL.date, 'hrv', 'year');
    expect(year.status).toBe('ok');
    if (year.status !== 'ok') return;
    expect(year.value.from).toBe(post.days[0]?.date);
    expect(year.value.points).toHaveLength(51);
  });

  it('ends W, M, 6M and Y on the selected day', () => {
    const week = trendsView(post, NORMAL.date, 'hrv', 'week');
    expect(week.status).toBe('ok');
    if (week.status !== 'ok') return;
    expect(week.value.points).toHaveLength(7);
    expect(week.value.points.at(-1)?.date).toBe(NORMAL.date);

    const month = trendsView(post, NORMAL.date, 'hrv', 'month');
    expect(month.status).toBe('ok');
    if (month.status !== 'ok') return;
    expect(month.value.points).toHaveLength(30);
    expect(month.value.points.at(-1)?.date).toBe(NORMAL.date);

    const sixMonths = trendsView(post, NORMAL.date, 'hrv', 'sixMonths');
    expect(sixMonths.status).toBe('ok');
    if (sixMonths.status !== 'ok') return;
    expect(sixMonths.value.points).toHaveLength(12);
    expect(sixMonths.value.points.at(-1)?.date).toBe(addDays(NORMAL.date, -14));

    const year = trendsView(post, ANCHOR, 'hrv', 'year');
    expect(year.status).toBe('ok');
    if (year.status !== 'ok') return;
    expect(year.value.points).toHaveLength(52);
    expect(year.value.points.at(-1)?.date).toBe(addDays(ANCHOR, -6));
  });

  it('returns only existing days near the start of the year', () => {
    const early = post.days[2];
    if (!early) throw new Error('Missing early day');
    for (const period of TREND_PERIODS) {
      const result = trendsView(post, early.date, 'hrv', period.id);
      expect(result.status, period.id).toBe('ok');
      if (result.status !== 'ok') continue;
      expect(result.value.to).toBe(early.date);
      if (period.id !== 'day') {
        expect(result.value.from).toBe(post.days[0]?.date);
      }
      for (const point of result.value.points) {
        expect(point.date >= result.value.from).toBe(true);
        expect(point.date <= early.date).toBe(true);
      }
    }
    const week = trendsView(post, early.date, 'hrv', 'week');
    expect(week.status).toBe('ok');
    if (week.status === 'ok') expect(week.value.points).toHaveLength(3);
  });

  it('keeps strap-off days as null points, never zero', () => {
    const afterGap = post.days[60];
    if (!afterGap) throw new Error('Missing day');
    const gapDates = new Set(
      post.days
        .filter((day) => day.readiness.status === 'no_data')
        .map((day) => day.date),
    );
    for (const metric of ['hrv', 'load', 'calories'] as const) {
      const result = trendsView(post, afterGap.date, metric, 'month');
      expect(result.status).toBe('ok');
      if (result.status !== 'ok') continue;
      let seenGap = false;
      for (const point of result.value.points) {
        if (!gapDates.has(point.date)) continue;
        seenGap = true;
        expect(point.value, `${metric} ${point.date}`).toBeNull();
      }
      expect(seenGap).toBe(true);
    }
  });

  it('summarises the year by its weekly averages', () => {
    const year = trendsView(post, ANCHOR, 'hrv', 'year');
    expect(year.status).toBe('ok');
    if (year.status !== 'ok') return;
    const values = year.value.points.flatMap((point) =>
      point.value === null ? [] : [point.value],
    );
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(year.value.summary.average).toBeCloseTo(average, 6);
    expect(year.value.summary.min).toBe(Math.min(...values));
    expect(year.value.summary.max).toBe(Math.max(...values));
    expect(year.value.summary.withData).toBe(values.length);
  });

  it('summarises the daily values in the window', () => {
    const week = trendsView(post, NORMAL.date, 'hrv', 'week');
    expect(week.status).toBe('ok');
    if (week.status !== 'ok') return;
    const values = post.days
      .slice(344, 351)
      .map((day) => day.hrv)
      .filter((value): value is number => value !== null);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(week.value.summary.average).toBeCloseTo(average, 6);
    expect(week.value.summary.min).toBe(Math.min(...values));
    expect(week.value.summary.max).toBe(Math.max(...values));
    expect(week.value.summary.withData).toBe(values.length);
    expect(week.value.summary.today).toBe(NORMAL.hrv);
  });

  it('draws the Day frame intraday for heart rate and single values otherwise', () => {
    const heart = trendsView(post, NORMAL.date, 'heartRate', 'day');
    expect(heart.status).toBe('ok');
    if (heart.status !== 'ok') return;
    expect(heart.value.points).toHaveLength(NORMAL.heartRate?.values.length ?? 0);
    expect(heart.value.summary.today).toBe(NORMAL.heartRate?.values.at(-1));

    const average = trendsView(post, NORMAL.date, 'avgHr', 'day');
    expect(average.status).toBe('ok');
    if (average.status === 'ok') {
      const values = NORMAL.heartRate?.values ?? [];
      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      expect(average.value.summary.today).toBeCloseTo(mean, 6);
    }

    const hrv = trendsView(post, NORMAL.date, 'hrv', 'day');
    expect(hrv.status).toBe('ok');
    if (hrv.status === 'ok') {
      expect(hrv.value.points).toEqual([{ date: NORMAL.date, value: NORMAL.hrv }]);
    }
  });

  it('has no reading on a strap-off day', () => {
    for (const period of TREND_PERIODS) {
      expect(trendsView(post, gapDay.date, 'hrv', period.id)).toEqual({
        status: 'no_data',
      });
    }
  });

  it('changes only anchor-derived metrics when sync completes', () => {
    const beforeDay = addDays(ANCHOR, -1);
    expect(trendsView(pre, beforeDay, 'hrv', 'week')).toEqual(
      trendsView(post, beforeDay, 'hrv', 'week'),
    );
    expect(trendsView(pre, ANCHOR, 'hrv', 'day')).toEqual({ status: 'no_data' });
    expect(trendsView(post, ANCHOR, 'hrv', 'day').status).toBe('ok');
    expect(trendsView(pre, ANCHOR, 'sleep', 'day')).toEqual({ status: 'no_data' });
    expect(trendsView(post, ANCHOR, 'sleep', 'day').status).toBe('ok');
  });
});

describe('trendBandFor', () => {
  it('uses the app thresholds for the five banded metrics', () => {
    expect(trendBandFor('temp', 0.5)).toBe('good');
    expect(trendBandFor('temp', 0.6)).toBe('fair');
    expect(trendBandFor('temp', -0.6)).toBe('low');
    expect(trendBandFor('load', 14)).toBe('good');
    expect(trendBandFor('load', 7)).toBe('fair');
    expect(trendBandFor('load', 6.9)).toBe('low');
    expect(trendBandFor('calories', 500)).toBe('good');
    expect(trendBandFor('calories', 300)).toBe('fair');
    expect(trendBandFor('calories', 299)).toBe('low');
    expect(trendBandFor('sleepHrs', 8)).toBe('good');
    expect(trendBandFor('sleepHrs', 7)).toBe('fair');
    expect(trendBandFor('sleepHrs', 6.9)).toBe('low');
    expect(trendBandFor('inBed', 8)).toBe('good');
    expect(trendBandFor('hrv', 50)).toBeNull();
  });

  it('counts the bands of the window and skips strap-off days', () => {
    const result = trendsView(post, NORMAL.date, 'sleepHrs', 'week');
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.value.bandCounts).not.toBeNull();
    const counts = result.value.bandCounts;
    if (!counts) return;
    expect(counts.good + counts.fair + counts.low).toBeLessThanOrEqual(7);
    expect(counts.good + counts.fair + counts.low).toBeGreaterThan(0);
  });
});
