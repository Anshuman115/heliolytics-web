import { describe, expect, it } from 'vitest';
import { stressView } from './stress';
import { ANCHOR, dayOf, okValue, post, pre, STRAP_OFF_INDEX } from './test-data';

describe('stressView', () => {
  it('returns the day average and zone minutes from the dataset', () => {
    const day = dayOf(post, post.days.length - 1);
    const value = okValue(stressView(post, ANCHOR));
    expect(day.stress).not.toBeNull();
    expect(value.average).toBe(day.stress?.average);
    expect(value.zones).toEqual(day.stress?.zones);
    expect(value.minutesCounted).toBe(960);
  });

  it('draws 48 half hours with the waking window filled and sleep null', () => {
    const value = okValue(stressView(post, ANCHOR));
    expect(value.halfHours).toHaveLength(48);
    expect(value.halfHours[0]?.at).toBe(`${ANCHOR}T00:00:00+05:30`);
    expect(value.halfHours[47]?.at).toBe(`${ANCHOR}T23:30:00+05:30`);
    expect(value.halfHours[11]?.value).toBeNull();
    expect(value.halfHours[12]?.value).not.toBeNull();
    expect(value.halfHours[43]?.value).not.toBeNull();
    expect(value.halfHours[44]?.value).toBeNull();

    for (const point of value.halfHours) {
      if (point.value !== null) {
        expect(point.value).toBeGreaterThanOrEqual(0);
        expect(point.value).toBeLessThanOrEqual(100);
      }
    }
  });

  it('keeps the half-hour mean close to the day average', () => {
    const value = okValue(stressView(post, ANCHOR));
    const filled = value.halfHours.filter((point) => point.value !== null);
    const mean = filled.reduce((sum, point) => sum + (point.value ?? 0), 0) / filled.length;
    expect(Math.abs(mean - value.average)).toBeLessThanOrEqual(3);
  });

  it('has no data on a strap-off day and is identical before and after a sync', () => {
    expect(stressView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
    expect(stressView(pre, ANCHOR)).toEqual(stressView(post, ANCHOR));
  });
});
