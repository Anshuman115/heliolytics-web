import { describe, expect, it } from 'vitest';
import { DEFAULT_MAX_HR, workoutZonesView, zoneOf } from './workout-zones';
import { okValue, post } from '@shared/lib/views/day/test-data';

describe('zoneOf', () => {
  it('uses the app zone starts on the default maximum', () => {
    expect(DEFAULT_MAX_HR).toBe(190);
    expect(zoneOf(94)).toBe(1);
    expect(zoneOf(95)).toBe(1);
    expect(zoneOf(114)).toBe(2);
    expect(zoneOf(133)).toBe(3);
    expect(zoneOf(152)).toBe(4);
    expect(zoneOf(171)).toBe(5);
  });
});

describe('workoutZonesView', () => {
  it('splits a workout into the five zones over its own length', () => {
    const workout = post.days.flatMap((day) => day.workouts)[0];
    expect(workout).toBeDefined();
    if (!workout) return;

    const value = okValue(workoutZonesView(post, workout.id));
    expect(value.zones).toHaveLength(5);
    expect(value.zones.map((zone) => zone.lowBpm)).toEqual([95, 114, 133, 152, 171]);
    expect(value.zones.at(-1)?.highBpm).toBeNull();
    expect(Math.abs(value.totalSeconds - workout.durationMin * 60)).toBeLessThanOrEqual(5 * 60);
    for (const zone of value.zones) {
      expect(zone.minutes).toBeGreaterThanOrEqual(0);
      expect(zone.seconds).toBeGreaterThanOrEqual(0);
    }
  });

  it('has no data for an unknown workout', () => {
    expect(workoutZonesView(post, 'missing-workout')).toEqual({ status: 'no_data' });
  });
});
