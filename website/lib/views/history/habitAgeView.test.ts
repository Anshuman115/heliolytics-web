import { describe, expect, it } from 'vitest';
import { addDays, buildDemo, DEMO_SEED } from '@shared/lib/demo';
import { HABIT_AGE_MIN_WEAR_DAYS, habitAgeView } from './index';

const ANCHOR = '2026-12-20';
const { pre, post } = buildDemo({ seed: DEMO_SEED, anchor: ANCHOR });
const gapDay = post.days.find((day) => day.readiness.status === 'no_data');
if (!gapDay) throw new Error('Demo dataset is missing a strap-off day');

describe('habitAgeView', () => {
  it('returns an estimate backed by six habits after enough wear', () => {
    const day = post.days[100];
    if (!day) throw new Error('Missing day');
    const result = habitAgeView(post, day.date);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.value.habits).toHaveLength(6);
    expect(result.value.realAge).toBe(34);
    expect(result.value.age).toBeGreaterThan(18);
    expect(result.value.age).toBeLessThan(90);
    expect(result.value.low).toBeLessThan(result.value.age);
    expect(result.value.high).toBeGreaterThan(result.value.age);
    expect(result.value.pace).toBeGreaterThan(0);
    expect(result.value.paceWord).toBe(
      result.value.pace < 1 ? 'slower' : result.value.pace > 1 ? 'faster' : 'same',
    );
    expect(result.value.wornDays.of).toBe(HABIT_AGE_MIN_WEAR_DAYS);
    expect(result.value.wornDays.n).toBe(HABIT_AGE_MIN_WEAR_DAYS);
    expect(result.value.sleepNights.of).toBe(7);
    expect(result.value.weekStart <= day.date).toBe(true);
    expect(result.value.nextUpdate).toBe(addDays(result.value.weekStart, 7));

    const effects = result.value.habits.reduce(
      (sum, habit) => sum + habit.effectYears,
      0,
    );
    expect(result.value.age).toBeCloseTo(34 + effects, 1);
  });

  it('reports insufficient wear before thirty days', () => {
    const day = post.days[10];
    if (!day) throw new Error('Missing day');
    const result = habitAgeView(post, day.date);
    expect(result.status).toBe('insufficient');
    if (result.status !== 'insufficient') return;
    expect(result.needed).toBe(HABIT_AGE_MIN_WEAR_DAYS);
    expect(result.have).toBe(11);
  });

  it('has no reading on a strap-off day', () => {
    expect(habitAgeView(post, gapDay.date)).toEqual({ status: 'no_data' });
  });

  it('keeps the same estimate when the anchor moves', () => {
    const shifted = buildDemo({ seed: DEMO_SEED, anchor: addDays(ANCHOR, 31) }).post;
    const day = post.days[200];
    if (!day) throw new Error('Missing day');
    const original = habitAgeView(post, day.date);
    const moved = habitAgeView(shifted, addDays(day.date, 31));
    expect(original.status).toBe('ok');
    expect(moved.status).toBe('ok');
    if (original.status !== 'ok' || moved.status !== 'ok') return;
    expect(moved.value.weekStart >= addDays(day.date, 24)).toBe(true);
    expect(moved.value.weekStart <= addDays(day.date, 31)).toBe(true);
    expect({
      ...moved.value,
      weekStart: original.value.weekStart,
      nextUpdate: original.value.nextUpdate,
    }).toEqual(original.value);
  });

  it('does not change on days before the anchor when sync completes', () => {
    const day = addDays(ANCHOR, -3);
    expect(habitAgeView(pre, day)).toEqual(habitAgeView(post, day));
  });
});
