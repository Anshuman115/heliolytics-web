import { describe, expect, it } from 'vitest';
import { addDays } from '@shared/lib/demo';
import { energyView } from './energy';
import {
  ANCHOR,
  dayOf,
  okValue,
  post,
  pre,
  shifted,
  STRAP_OFF_INDEX,
} from '@shared/lib/views/day/test-data';

describe('energyView', () => {
  it('splits the recharge and the drain and reports the battery now', () => {
    const value = okValue(energyView(post, ANCHOR));
    const { sleep, calmRest } = value.rechargeSplit;
    const { movement, stress, awake } = value.drainSplit;
    expect(sleep + calmRest).toBe(value.recharged);
    expect(movement + stress + awake).toBe(value.drained);
    expect(value.now).toBe(Math.max(0, Math.min(100, value.recharged - value.drained)));
    expect(value.now).toBeGreaterThanOrEqual(0);
    expect(value.now).toBeLessThanOrEqual(100);
  });

  it('draws 30 mornings ending on the selected day, gaps null', () => {
    const value = okValue(energyView(post, ANCHOR));
    expect(value.waking30).toHaveLength(30);
    expect(value.waking30[0]?.date).toBe(addDays(ANCHOR, -29));
    expect(value.waking30.at(-1)).toEqual({ date: ANCHOR, value: value.now });
    for (const point of value.waking30) {
      if (point.value !== null) {
        expect(point.value).toBeGreaterThanOrEqual(0);
        expect(point.value).toBeLessThanOrEqual(100);
      }
    }
  });

  it('has no data before the anchor night syncs or on a strap-off day', () => {
    expect(energyView(pre, ANCHOR)).toEqual({ status: 'no_data' });
    expect(energyView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
  });

  it('gives the same morning for the same day index under another anchor', () => {
    const value = okValue(energyView(shifted, addDays(ANCHOR, 31)));
    const original = okValue(energyView(post, ANCHOR));
    expect(value.now).toBe(original.now);
    expect(value.recharged).toBe(original.recharged);
    expect(value.drained).toBe(original.drained);
    expect(value.drainSplit).toEqual(original.drainSplit);
    expect(value.rechargeSplit).toEqual(original.rechargeSplit);
  });
});
