import { describe, expect, it } from 'vitest';
import { addDays, buildDemo, DEMO_SEED } from '@shared/lib/demo';
import { VO2_MAX_SCALE, vo2MaxBandFor, vo2MaxView } from './index';

const ANCHOR = '2026-12-20';
const { pre, post } = buildDemo({ seed: DEMO_SEED, anchor: ANCHOR });
const gapDay = post.days.find((day) => day.readiness.status === 'no_data');
if (!gapDay) throw new Error('Demo dataset is missing a strap-off day');

describe('vo2MaxView', () => {
  it('returns an estimate, its band and the last 30 days', () => {
    const day = post.days[340];
    if (!day) throw new Error('Missing day');
    const result = vo2MaxView(post, day.date);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.value.value).toBeGreaterThanOrEqual(28);
    expect(result.value.value).toBeLessThanOrEqual(62);
    expect(result.value.unit).toBe('ml/kg/min');
    expect(result.value.band).toEqual(vo2MaxBandFor(result.value.value));
    expect(result.value.bandIndex).toBe(
      VO2_MAX_SCALE.bands.indexOf(result.value.band),
    );
    expect(result.value.fitnessAgeYears).toBeGreaterThanOrEqual(20);
    expect(result.value.fitnessAgeYears).toBeLessThanOrEqual(79);
    expect(result.value.totals30).toHaveLength(30);
    expect(result.value.totals30[0]?.date).toBe(addDays(day.date, -29));
    expect(result.value.totals30.at(-1)?.date).toBe(day.date);
    expect(result.value.totals30.at(-1)?.value).toBe(result.value.value);
  });

  it('lists recent runs newest first', () => {
    const day = post.days[340];
    if (!day) throw new Error('Missing day');
    const result = vo2MaxView(post, day.date);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.value.runs).toBe(result.value.sources.length);
    expect(result.value.sources.length).toBeLessThanOrEqual(4);
    for (const [index, source] of result.value.sources.entries()) {
      const record = post.days.find((entry) => entry.date === source.date);
      expect(record?.workouts.some((workout) => workout.steps > 0)).toBe(true);
      expect(source.sport === 'Run' || source.sport === 'Hike').toBe(true);
      const next = result.value.sources[index + 1];
      if (next) expect(source.date > next.date).toBe(true);
    }
  });

  it('marks gap days as gaps in the 30-day strip', () => {
    const day = post.days[62];
    if (!day) throw new Error('Missing day');
    const result = vo2MaxView(post, day.date);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    const strapOff = result.value.totals30.filter((entry) => entry.weight === null);
    expect(strapOff.length).toBeGreaterThan(0);
    for (const entry of strapOff) expect(entry.value).toBeNull();
  });

  it('has no reading on a strap-off day', () => {
    expect(vo2MaxView(post, gapDay.date)).toEqual({ status: 'no_data' });
    expect(vo2MaxView(post, '1990-01-01')).toEqual({ status: 'no_data' });
  });

  it('keeps the same estimate when the anchor moves', () => {
    const shifted = buildDemo({ seed: DEMO_SEED, anchor: addDays(ANCHOR, 31) }).post;
    const day = post.days[250];
    if (!day) throw new Error('Missing day');
    const original = vo2MaxView(post, day.date);
    const moved = vo2MaxView(shifted, addDays(day.date, 31));
    expect(original.status).toBe('ok');
    expect(moved.status).toBe('ok');
    if (original.status !== 'ok' || moved.status !== 'ok') return;
    expect(moved.value.value).toBe(original.value.value);
    expect(moved.value.band).toEqual(original.value.band);
    expect(moved.value.totals30.map((entry) => entry.value)).toEqual(
      original.value.totals30.map((entry) => entry.value),
    );
  });

  it('does not change on days before the anchor when sync completes', () => {
    const day = addDays(ANCHOR, -2);
    expect(vo2MaxView(pre, day)).toEqual(vo2MaxView(post, day));
  });
});
