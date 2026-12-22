import { describe, expect, it } from 'vitest';
import { addDays } from '@shared/lib/demo';
import { FULL_WEAR_MIN } from '@shared/lib/views/day/helpers';
import { wearView } from './wear';
import { ANCHOR, dayOf, okValue, post, pre, shifted, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

function minutesOf(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

describe('wearView', () => {
  it('covers the whole day with contiguous segments', () => {
    const value = okValue(wearView(post, ANCHOR));
    expect(value.segments[0]?.start).toBe('00:00');
    expect(value.segments.at(-1)?.end).toBe('24:00');
    for (let index = 1; index < value.segments.length; index += 1) {
      expect(value.segments[index]?.start).toBe(value.segments[index - 1]?.end);
    }
    const total = value.wornMin + value.offMin + value.chargingMin;
    expect(total).toBe(1440);
    for (const segment of value.segments) {
      expect(minutesOf(segment.end)).toBeGreaterThan(minutesOf(segment.start));
    }
  });

  it('sums the worn minutes and marks a part day against the 10-hour floor', () => {
    const value = okValue(wearView(post, ANCHOR));
    expect(value.thresholdMin).toBe(FULL_WEAR_MIN);
    expect(value.partial).toBe(value.wornMin < FULL_WEAR_MIN);
    const worn = value.segments
      .filter((segment) => segment.state === 'worn')
      .reduce((sum, segment) => sum + minutesOf(segment.end) - minutesOf(segment.start), 0);
    expect(value.wornMin).toBe(worn);
  });

  it('has no data on a strap-off day and is identical before and after a sync', () => {
    expect(wearView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
    expect(wearView(pre, ANCHOR)).toEqual(wearView(post, ANCHOR));
  });

  it('gives the same segments for the same day index under another anchor', () => {
    expect(wearView(shifted, addDays(ANCHOR, 31))).toEqual(wearView(post, ANCHOR));
  });
});
