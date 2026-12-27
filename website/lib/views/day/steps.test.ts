import { describe, expect, it } from 'vitest';
import { stepsView, STEP_GOAL } from './steps';
import { ANCHOR, dayOf, okValue, post, pre, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle] ?? 0;
  return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

describe('stepsView', () => {
  it('matches the day total and the app goal', () => {
    const day = dayOf(post, post.days.length - 1);
    const value = okValue(stepsView(post, ANCHOR));
    expect(value.total).toBe(day.steps);
    expect(value.goal).toBe(STEP_GOAL);
    expect(value.goalMet).toBe((day.steps ?? 0) >= STEP_GOAL);
    expect(value.percentOfGoal).toBe(Math.round(((day.steps ?? 0) * 100) / STEP_GOAL));
  });

  it('does not display a completed goal one step early', () => {
    const days = post.days.map((day) => day.date === ANCHOR ? { ...day, steps: STEP_GOAL - 1 } : day);
    expect(okValue(stepsView({ ...post, days }, ANCHOR)).percentOfGoal).toBe(99);
  });

  it('reads the usual count from the previous 30 days', () => {
    const index = post.days.length - 1;
    const history = post.days
      .slice(index - 30, index)
      .flatMap((day) => (day.steps === null ? [] : [day.steps]));
    const expected = Math.round(median(history));
    const value = okValue(stepsView(post, ANCHOR));
    expect(value.usualByNow).toBe(expected);
    expect(value.aheadOfUsual).toBe(value.total >= expected);
  });

  it('has no usual count on the first recorded day and no data when the strap was off', () => {
    const first = okValue(stepsView(post, dayOf(post, 0).date));
    expect(first.usualByNow).toBeNull();
    expect(first.aheadOfUsual).toBe(false);
    expect(stepsView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
  });

  it('is identical before and after a sync', () => {
    expect(stepsView(pre, ANCHOR)).toEqual(stepsView(post, ANCHOR));
  });
});
