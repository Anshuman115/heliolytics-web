import { describe, expect, it } from 'vitest';
import { LONG_SIT_MIN, onYourFeetView } from './on-your-feet';
import { ANCHOR, dayOf, okValue, post, pre, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

describe('onYourFeetView', () => {
  it('adds walk, run and stand into the on-feet total and fills the waking window', () => {
    const day = dayOf(post, post.days.length - 1);
    const value = okValue(onYourFeetView(post, ANCHOR));
    const expectedRun = day.movement.reduce(
      (sum, movement) => sum + (movement.kind === 'Run' ? movement.durationMin : 0),
      0,
    );
    expect(value.runMin).toBe(expectedRun);
    expect(value.onFeetMin).toBe(value.runMin + value.walkMin + value.standMin);
    expect(value.sitMin).toBe(960 - value.onFeetMin);
    expect(value.longestSitMin).toBeLessThanOrEqual(value.sitMin);
    expect(value.longSit).toBe(value.longestSitMin >= LONG_SIT_MIN);
  });

  it('has no data on a strap-off day and is identical before and after a sync', () => {
    expect(onYourFeetView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
    expect(onYourFeetView(pre, ANCHOR)).toEqual(onYourFeetView(post, ANCHOR));
  });
});
