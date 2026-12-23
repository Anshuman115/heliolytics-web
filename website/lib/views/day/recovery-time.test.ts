import { describe, expect, it } from 'vitest';
import { isoAt } from '@shared/lib/demo';
import { recoveryTimeView } from './recovery-time';
import { ANCHOR, dayOf, okValue, post, pre, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

describe('recoveryTimeView', () => {
  it('sets the window from the newest workout and reports it recovered for a past day', () => {
    const index = 100;
    const day = dayOf(post, index);
    const workout = day.workouts[0];
    expect(workout).toBeDefined();
    const intensity = (workout?.hr.avg ?? 0) >= 150 ? 3 : (workout?.hr.avg ?? 0) >= 130 ? 2 : 1;
    const recoveryMin = (workout?.durationMin ?? 0) * intensity;
    const startMin = Number(workout?.start.slice(11, 13)) * 60 + Number(workout?.start.slice(14, 16));

    const value = okValue(recoveryTimeView(post, day.date));
    expect(value.workoutId).toBe(workout?.id);
    expect(value.windowHours).toBe(Math.ceil(recoveryMin / 60));
    expect(value.readyAt).toBe(isoAt(day.date, startMin + (workout?.durationMin ?? 0) + recoveryMin));
    expect(value.recovered).toBe(true);
    expect(value.hoursLeft).toBe(0);
  });

  it('returns an empty window on a day with no workout', () => {
    const day = dayOf(post, 0);
    expect(day.workouts).toHaveLength(0);
    expect(recoveryTimeView(post, day.date)).toEqual({
      status: 'ok',
      value: {
        hoursLeft: null,
        readyAt: null,
        workoutId: null,
        recovered: null,
        windowHours: null,
      },
    });
  });

  it('has no data on a strap-off day and is identical before and after a sync', () => {
    expect(recoveryTimeView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({
      status: 'no_data',
    });
    expect(recoveryTimeView(pre, ANCHOR)).toEqual(recoveryTimeView(post, ANCHOR));
  });
});
