import { describe, expect, it } from 'vitest';
import { nightVitalsView } from './night-vitals';
import { ANCHOR, dayOf, okValue, post, pre, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

describe('nightVitalsView', () => {
  it('returns the night fields straight from the day', () => {
    const day = dayOf(post, post.days.length - 1);
    const value = okValue(nightVitalsView(post, ANCHOR));
    const sleepingHr = day.readiness.contributors.find((entry) => entry.name === 'sleeping_hr');
    expect(value.sleepStart).toBe(day.sleep.main?.start);
    expect(value.sleepEnd).toBe(day.sleep.main?.end);
    expect(value.restingHr).toBe(Math.round(sleepingHr?.value ?? 0));
    expect(value.hrv).toBe(day.hrv);
    expect(value.sdnn).toBe(day.sdnn);
    expect(value.respiration).toBe(day.respiration);
    expect(value.spo2).toEqual(day.spo2);
    expect(value.skinTemperature).toEqual(day.skinTemperature);
  });

  it('falls back to the lowest recorded heart rate before a baseline exists', () => {
    const early = dayOf(post, 3);
    const value = okValue(nightVitalsView(post, early.date));
    const lowest = Math.min(...(early.heartRate?.values ?? [0]));
    expect(value.restingHr).toBe(lowest);
  });

  it('has no data before the anchor night syncs or on a strap-off day', () => {
    expect(nightVitalsView(pre, ANCHOR)).toEqual({ status: 'no_data' });
    expect(nightVitalsView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({
      status: 'no_data',
    });
  });
});
