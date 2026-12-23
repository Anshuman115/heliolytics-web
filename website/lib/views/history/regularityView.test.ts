import { describe, expect, it } from 'vitest';
import { addDays, buildDemo, DEMO_SEED } from '@shared/lib/demo';
import {
  REGULARITY_FAIR_FLOOR,
  REGULARITY_MIN_NIGHTS,
  REGULARITY_REGULAR_FLOOR,
  regularityBandFor,
  regularityView,
} from './index';

const ANCHOR = '2026-12-20';
const { pre, post } = buildDemo({ seed: DEMO_SEED, anchor: ANCHOR });
const gapDay = post.days.find((day) => day.readiness.status === 'no_data');
if (!gapDay) throw new Error('Demo dataset is missing a strap-off day');

describe('regularityView', () => {
  it('returns a seven-night index and thirty-night strip on a normal day', () => {
    const week = regularityView(post, ANCHOR, 7);
    expect(week.status).toBe('ok');
    if (week.status !== 'ok') return;
    expect(week.value.nights).toBe(7);
    expect(week.value.minNights).toBe(REGULARITY_MIN_NIGHTS);
    expect(week.value.scores).toHaveLength(7);
    expect(week.value.dots).toHaveLength(7);
    expect(week.value.scores.at(-1)?.date).toBe(ANCHOR);
    expect(week.value.index).toBeGreaterThanOrEqual(0);
    expect(week.value.index).toBeLessThanOrEqual(100);
    expect(week.value.band).toBe(regularityBandFor(week.value.index));
    expect(week.value.usual.onset).toMatch(/^\d{2}:\d{2}$/);
    expect(week.value.usual.wake).toMatch(/^\d{2}:\d{2}$/);

    const month = regularityView(post, ANCHOR, 30);
    expect(month.status).toBe('ok');
    if (month.status !== 'ok') return;
    expect(month.value.nights).toBe(30);
    expect(month.value.scores).toHaveLength(30);
    expect(month.value.dots).toHaveLength(30);
  });

  it('uses the app band cut-offs', () => {
    expect(regularityBandFor(REGULARITY_REGULAR_FLOOR)).toBe('regular');
    expect(regularityBandFor(REGULARITY_REGULAR_FLOOR - 1)).toBe('fair');
    expect(regularityBandFor(REGULARITY_FAIR_FLOOR)).toBe('fair');
    expect(regularityBandFor(REGULARITY_FAIR_FLOOR - 1)).toBe('irregular');
  });

  it('reports insufficient nights before seven are worn', () => {
    const early = post.days[3];
    if (!early) throw new Error('Missing early day');
    const result = regularityView(post, early.date, 7);
    expect(result.status).toBe('insufficient');
    if (result.status !== 'insufficient') return;
    expect(result.needed).toBe(REGULARITY_MIN_NIGHTS);
    expect(result.have).toBe(4);
  });

  it('has no reading on a strap-off day, even with earlier nights', () => {
    expect(regularityView(post, gapDay.date, 7)).toEqual({ status: 'no_data' });
    expect(regularityView(post, gapDay.date, 30)).toEqual({ status: 'no_data' });
  });

  it('needs the anchor night for a seven-night index', () => {
    const before = regularityView(pre, ANCHOR, 7);
    expect(before.status).toBe('insufficient');
    if (before.status !== 'insufficient') return;
    expect(before.have).toBe(6);

    const after = regularityView(post, ANCHOR, 7);
    expect(after.status).toBe('ok');

    const month = regularityView(pre, ANCHOR, 30);
    expect(month.status).toBe('ok');
    if (month.status !== 'ok') return;
    expect(month.value.dots.at(-1)).toBeNull();
    expect(month.value.scores).toHaveLength(29);
  });

  it('keeps the same scores when the anchor moves', () => {
    const shifted = buildDemo({ seed: DEMO_SEED, anchor: addDays(ANCHOR, 31) }).post;
    const day = post.days[300];
    if (!day) throw new Error('Missing day');
    const original = regularityView(post, day.date, 7);
    const moved = regularityView(shifted, addDays(day.date, 31), 7);
    expect(original.status).toBe('ok');
    expect(moved.status).toBe('ok');
    if (original.status !== 'ok' || moved.status !== 'ok') return;
    expect(moved.value.scores.map((night) => night.score)).toEqual(
      original.value.scores.map((night) => night.score),
    );
    expect(moved.value.index).toBe(original.value.index);
  });

  it('does not change on days before the anchor when sync completes', () => {
    const day = addDays(ANCHOR, -1);
    expect(regularityView(pre, day, 7)).toEqual(regularityView(post, day, 7));
    expect(regularityView(pre, day, 30)).toEqual(regularityView(post, day, 30));
  });
});
