import { describe, expect, it } from 'vitest';
import { addDays, sleepBandFor } from '@shared/lib/demo';
import { SLEEP_NEED_MIN, sleepScoreView } from './sleep-score';
import {
  ANCHOR,
  dayOf,
  okValue,
  post,
  pre,
  shifted,
  STRAP_OFF_INDEX,
  TRUNCATED_NIGHT_INDEX,
} from '@shared/lib/views/day/test-data';

describe('sleepScoreView', () => {
  it('rates Time asleep and Staying asleep from the night', () => {
    const day = dayOf(post, post.days.length - 1);
    const main = day.sleep.main;
    expect(main).not.toBeNull();
    const asleep = (main?.stages.deep ?? 0) + (main?.stages.light ?? 0) + (main?.stages.rem ?? 0);
    const awake = main?.stages.wake ?? 0;
    const value = okValue(sleepScoreView(post, ANCHOR));

    const percent = (asleep * 100) / SLEEP_NEED_MIN;
    const expectedAsleep =
      percent >= 90 ? 'onTrack' : percent >= 75 ? 'holdingBackALittle' : 'holdingBack';
    const expectedAwake = awake < 20 ? 'helping' : awake <= 30 ? 'onTrack' : awake <= 45 ? 'holdingBackALittle' : 'holdingBack';

    expect(value.factors).toHaveLength(2);
    expect(value.factors[0]).toMatchObject({
      key: 'asleep',
      label: 'Time asleep',
      value: asleep,
      need: SLEEP_NEED_MIN,
      rating: expectedAsleep,
    });
    expect(value.factors[1]).toMatchObject({
      key: 'awakeAfterOnset',
      label: 'Staying asleep',
      value: awake,
      rating: expectedAwake,
    });
    expect(value.band).toBe(sleepBandFor(value.score));
    expect(value.score).toBeGreaterThanOrEqual(1);
    expect(value.score).toBeLessThanOrEqual(100);
  });

  it('has no data before a sync, on a strap-off day, or on a trimmed night', () => {
    expect(sleepScoreView(pre, ANCHOR)).toEqual({ status: 'no_data' });
    expect(sleepScoreView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
    expect(sleepScoreView(post, dayOf(post, TRUNCATED_NIGHT_INDEX).date)).toEqual({
      status: 'no_data',
    });
  });

  it('gives the same score for the same day index under another anchor', () => {
    const value = okValue(sleepScoreView(shifted, addDays(ANCHOR, 31)));
    expect(value.score).toBe(okValue(sleepScoreView(post, ANCHOR)).score);
  });
});
