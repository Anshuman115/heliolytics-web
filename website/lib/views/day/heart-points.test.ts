import { describe, expect, it } from 'vitest';
import type { DemoDay } from '@shared/lib/demo';
import { HEART_POINTS_AIM, heartPointsView } from './heart-points';
import { ANCHOR, dayOf, okValue, post, pre, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

function pointsOf(day: DemoDay): number {
  const workouts = day.workouts.reduce(
    (sum, workout) => sum + Math.round(workout.durationMin * (workout.hr.avg >= 140 ? 2 : 1)),
    0,
  );
  return workouts + Math.round((day.steps ?? 0) / 250);
}

describe('heartPointsView', () => {
  it('derives the day and the rolling seven-day total from the source days', () => {
    const index = post.days.length - 1;
    const value = okValue(heartPointsView(post, ANCHOR));
    expect(value.aim).toBe(HEART_POINTS_AIM);
    expect(value.points).toBe(pointsOf(dayOf(post, index)));
    expect(value.points).toBe(value.sources.reduce((sum, source) => sum + source.points, 0));
    expect(value.days7).toHaveLength(7);
    expect(value.days7.at(-1)?.date).toBe(ANCHOR);
    expect(value.days7.map((entry) => entry.points)).toEqual(
      post.days.slice(index - 6, index + 1).map(pointsOf),
    );
    expect(value.total7).toBe(value.days7.reduce((sum, entry) => sum + entry.points, 0));
    expect(value.aimMet).toBe(value.total7 >= HEART_POINTS_AIM);
    expect(value.remaining).toBe(value.aimMet ? null : HEART_POINTS_AIM - value.total7);
  });

  it('reports insufficient history before seven days exist', () => {
    expect(heartPointsView(post, dayOf(post, 2).date)).toEqual({
      status: 'insufficient',
      needed: 7,
      have: 3,
    });
  });

  it('has no data on a strap-off day or when the window covers a gap', () => {
    expect(heartPointsView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
    expect(heartPointsView(post, dayOf(post, 60).date)).toEqual({ status: 'no_data' });
  });

  it('is identical before and after a sync', () => {
    expect(heartPointsView(pre, ANCHOR)).toEqual(heartPointsView(post, ANCHOR));
  });
});
