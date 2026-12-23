import { describe, expect, it } from 'vitest';
import type { DemoDay } from '@shared/lib/demo';
import { ACTIVE_MINUTES_AIM, activeMinutesView } from './active-minutes';
import { ANCHOR, dayOf, okValue, post, pre, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

function splitOf(day: DemoDay): { moderate: number; vigorous: number } {
  let moderate = 0;
  let vigorous = 0;
  for (const workout of day.workouts) {
    if (workout.hr.avg >= 140) vigorous += workout.durationMin;
    else moderate += workout.durationMin;
  }
  for (const movement of day.movement) {
    if (movement.kind === 'Run') vigorous += movement.durationMin;
    else moderate += movement.durationMin;
  }
  return { moderate, vigorous };
}

describe('activeMinutesView', () => {
  it('classifies the day and sums the rolling seven-day total', () => {
    const index = post.days.length - 1;
    const value = okValue(activeMinutesView(post, ANCHOR));
    const split = splitOf(dayOf(post, index));
    expect(value.moderate).toBe(split.moderate);
    expect(value.vigorous).toBe(split.vigorous);
    expect(value.total).toBe(split.moderate + split.vigorous);
    expect(value.aim).toBe(ACTIVE_MINUTES_AIM);
    expect(value.days7).toHaveLength(7);
    expect(value.days7.at(-1)?.date).toBe(ANCHOR);
    expect(value.days7.slice(0, 6).map((entry) => ({ ...entry }))).toEqual(
      post.days.slice(index - 6, index).map((day) => ({ date: day.date, ...splitOf(day) })),
    );
    expect(value.total7).toBe(
      value.days7.reduce((sum, entry) => sum + entry.moderate + entry.vigorous, 0),
    );
    expect(value.aimMet).toBe(value.total7 >= ACTIVE_MINUTES_AIM);
    expect(value.remaining).toBe(value.aimMet ? null : ACTIVE_MINUTES_AIM - value.total7);
  });

  it('reports insufficient history before seven days exist', () => {
    expect(activeMinutesView(post, dayOf(post, 0).date)).toEqual({
      status: 'insufficient',
      needed: 7,
      have: 1,
    });
  });

  it('has no data on a strap-off day or when the window covers a gap', () => {
    expect(activeMinutesView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({
      status: 'no_data',
    });
    expect(activeMinutesView(post, dayOf(post, 60).date)).toEqual({ status: 'no_data' });
  });

  it('is identical before and after a sync', () => {
    expect(activeMinutesView(pre, ANCHOR)).toEqual(activeMinutesView(post, ANCHOR));
  });
});
