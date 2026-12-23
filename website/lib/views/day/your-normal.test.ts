import { describe, expect, it } from 'vitest';
import { normalZoneFor, yourNormalView } from './your-normal';
import { ANCHOR, dayOf, okValue, post, pre, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const position = p * (sorted.length - 1);
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower] ?? 0;
  const part = position - lower;
  return (sorted[lower] ?? 0) * (1 - part) + (sorted[upper] ?? 0) * part;
}

describe('yourNormalView', () => {
  it('puts the night signals against the previous 30 nights', () => {
    const index = post.days.length - 1;
    const day = dayOf(post, index);
    const value = okValue(yourNormalView(post, ANCHOR));
    expect(value.baseline).toEqual({ nights: 30, of: 30 });
    expect(value.signals.map((signal) => signal.id)).toEqual(['hrv', 'rhr', 'breath', 'temp']);

    const previous = post.days.slice(index - 30, index);
    const hrvValues = previous.flatMap((entry) => (entry.hrv === null ? [] : [entry.hrv]));
    const signal = value.signals[0];
    expect(signal?.value).toBe(day.hrv);
    expect(signal?.low).toBe(Math.round(percentile(hrvValues, 0.25) * 10) / 10);
    expect(signal?.high).toBe(Math.round(percentile(hrvValues, 0.75) * 10) / 10);
    expect(signal?.zone).toBe(normalZoneFor(signal?.value ?? null, signal?.low ?? null, signal?.high ?? null));
  });

  it('reports insufficient history before 14 nights exist', () => {
    expect(yourNormalView(post, dayOf(post, 5).date)).toEqual({
      status: 'insufficient',
      needed: 14,
      have: 5,
    });
  });

  it('has no data before the anchor night syncs or on a strap-off day', () => {
    expect(yourNormalView(pre, ANCHOR)).toEqual({ status: 'no_data' });
    expect(yourNormalView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({
      status: 'no_data',
    });
  });
});
