import { describe, expect, it } from 'vitest';
import { distanceView } from './distance';
import { ANCHOR, dayOf, okValue, post, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

describe('distanceView', () => {
  it('reads the step count as metres at a 0.75 m stride', () => {
    const day = dayOf(post, post.days.length - 1);
    const value = okValue(distanceView(post, ANCHOR));
    expect(value.totalM).toBe(Math.round((day.steps ?? 0) * 0.75));
    expect(value.km).toBe(Math.round(value.totalM / 100) / 10);
  });

  it('has no data on a strap-off day', () => {
    expect(distanceView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
  });
});
