import { describe, expect, it } from 'vitest';
import { addDays } from '@shared/lib/demo';
import { floorsView, FLOORS_GOAL } from './floors';
import { ANCHOR, dayOf, okValue, post, shifted, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

describe('floorsView', () => {
  it('uses the goal of 10 and reports the percentage against it', () => {
    const value = okValue(floorsView(post, ANCHOR));
    expect(value.goal).toBe(FLOORS_GOAL);
    expect(value.total).toBeGreaterThanOrEqual(3);
    expect(value.total).toBeLessThanOrEqual(15);
    expect(value.goalMet).toBe(value.total >= FLOORS_GOAL);
    expect(value.percentOfGoal).toBe(Math.round((value.total * 100) / FLOORS_GOAL));
  });

  it('gives the same value for the same day index under another anchor', () => {
    expect(floorsView(shifted, addDays(ANCHOR, 31))).toEqual(floorsView(post, ANCHOR));
  });

  it('has no data on a strap-off day', () => {
    expect(floorsView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
  });
});
