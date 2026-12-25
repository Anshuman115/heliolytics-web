import { describe, expect, it } from 'vitest';
import { addDays, buildDemo, DEMO_SEED } from '@shared/lib/demo';
import { allMetricBandFor, allMetricsView, regularityView } from './index';

const ANCHOR = '2026-12-20';
const { pre, post } = buildDemo({ seed: DEMO_SEED, anchor: ANCHOR });
const gapDay = post.days.find((day) => day.readiness.status === 'no_data');
if (!gapDay) throw new Error('Demo dataset is missing a strap-off day');

const NORMAL = post.days[350];
if (!NORMAL) throw new Error('Missing normal day');

const EXPECTED_IDS = [
  'recovery',
  'energy',
  'recoveryTime',
  'vo2Max',
  'sleep',
  'regularity',
  'disturbances',
  'steps',
  'heartPoints',
  'calories',
  'load',
  'activeMinutes',
  'distance',
  'floors',
  'onYourFeet',
  'heartRate',
  'restingHr',
  'hrv',
  'spo2',
  'skinTemp',
  'breath',
  'stress',
];

describe('allMetricsView', () => {
  it('lists the five groups and twenty-two rows in the app order', () => {
    const result = allMetricsView(post, NORMAL.date);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.value.rows.map((row) => row.id)).toEqual(EXPECTED_IDS);
    expect(result.value.groups.map((group) => group.label)).toEqual([
      'Recovery',
      'Sleep',
      'Activity',
      'Heart',
      'Body',
    ]);
    expect(result.value.groups.map((group) => group.caption)).toEqual([
      'RECOVERY',
      'SLEEP',
      'ACTIVITY',
      'HEART',
      'BODY',
    ]);
  });

  it('reads the values the dataset stores', () => {
    const result = allMetricsView(post, NORMAL.date);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    const row = (id: string) => result.value.rows.find((entry) => entry.id === id);
    expect(row('steps')?.value).toBe(NORMAL.steps);
    expect(row('load')?.value).toBe(NORMAL.trimp);
    expect(row('hrv')?.value).toBe(NORMAL.hrv);
    expect(row('spo2')?.value).toBe(NORMAL.spo2.value);
    expect(row('skinTemp')?.value).toBe(NORMAL.skinTemperature.deviation);
    expect(row('breath')?.value).toBe(NORMAL.respiration);
    expect(row('stress')?.value).toBe(NORMAL.stress?.average);
    expect(row('heartRate')?.value).toBe(NORMAL.heartRate?.values.at(-1));

    const regularity = regularityView(post, NORMAL.date, 7);
    expect(regularity.status).toBe('ok');
    if (regularity.status === 'ok') {
      expect(row('regularity')?.value).toBe(regularity.value.index);
    }
    expect(row('sleep')?.value).not.toBeNull();
  });

  it('bands every present value with the app presentation rules', () => {
    const result = allMetricsView(post, NORMAL.date);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    for (const row of result.value.rows) {
      if (row.value === null) {
        expect(row.band).toBeNull();
        expect(row.display).toBeNull();
        continue;
      }
      expect(row.band).toBe(allMetricBandFor(row.id, row.value));
      expect(row.display).not.toBeNull();
    }
  });

  it('formats the values the way the list shows them', () => {
    const result = allMetricsView(post, NORMAL.date);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    const row = (id: string) => result.value.rows.find((entry) => entry.id === id);
    expect(row('skinTemp')?.display).toMatch(/^[+-]\d/);
    expect(row('onYourFeet')?.display).toMatch(/^(\d+ h \d{2}|\d+)$/);
    expect(row('steps')?.display).toMatch(/^[\d,]+$/);
  });

  it('uses the app band thresholds', () => {
    expect(allMetricBandFor('recovery', 75)).toBe('good');
    expect(allMetricBandFor('recovery', 74)).toBe('fair');
    expect(allMetricBandFor('recovery', 59)).toBe('low');
    expect(allMetricBandFor('steps', 8000)).toBe('good');
    expect(allMetricBandFor('steps', 4000)).toBe('fair');
    expect(allMetricBandFor('steps', 3999)).toBe('low');
    expect(allMetricBandFor('recoveryTime', 0)).toBe('good');
    expect(allMetricBandFor('recoveryTime', 24)).toBe('fair');
    expect(allMetricBandFor('recoveryTime', 25)).toBe('low');
    expect(allMetricBandFor('heartRate', 50)).toBe('good');
    expect(allMetricBandFor('heartRate', 101)).toBe('fair');
    expect(allMetricBandFor('skinTemp', -0.5)).toBe('good');
    expect(allMetricBandFor('skinTemp', 0.8)).toBe('fair');
    expect(allMetricBandFor('stress', 40)).toBe('good');
    expect(allMetricBandFor('stress', 70)).toBe('fair');
    expect(allMetricBandFor('stress', 71)).toBe('low');
  });

  it('has no list on a strap-off day', () => {
    expect(allMetricsView(post, gapDay.date)).toEqual({ status: 'no_data' });
    expect(allMetricsView(post, '1990-01-01')).toEqual({ status: 'no_data' });
  });

  it('leaves the unsynced night empty without inventing values', () => {
    const result = allMetricsView(pre, ANCHOR);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    const row = (id: string) => result.value.rows.find((entry) => entry.id === id);
    expect(row('sleep')?.value).toBeNull();
    expect(row('regularity')?.value).toBeNull();
    expect(row('heartRate')?.value).toBeNull();
    expect(row('recovery')?.value).toBeNull();
    expect(row('energy')?.value).toBeNull();
    expect(row('restingHr')?.value).toBeNull();
    expect(row('floors')?.value).not.toBeNull();
  });

  it('keeps the same values when the anchor moves', () => {
    const shifted = buildDemo({ seed: DEMO_SEED, anchor: addDays(ANCHOR, 31) }).post;
    const day = post.days[220];
    if (!day) throw new Error('Missing day');
    const original = allMetricsView(post, day.date);
    const moved = allMetricsView(shifted, addDays(day.date, 31));
    expect(original.status).toBe('ok');
    expect(moved.status).toBe('ok');
    if (original.status !== 'ok' || moved.status !== 'ok') return;
    expect(moved.value.rows.map((row) => [row.id, row.value])).toEqual(
      original.value.rows.map((row) => [row.id, row.value]),
    );
  });

  it('does not change on days before the anchor when sync completes', () => {
    const day = addDays(ANCHOR, -4);
    expect(allMetricsView(pre, day)).toEqual(allMetricsView(post, day));
  });
});
