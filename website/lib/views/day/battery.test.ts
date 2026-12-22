import { describe, expect, it } from 'vitest';
import { addDays } from '@shared/lib/demo';
import { batteryView } from './battery';
import { ANCHOR, dayOf, okValue, post, pre, shifted, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';

describe('batteryView', () => {
  it('reads the level now and 14 days of history ending on the day', () => {
    const value = okValue(batteryView(post, ANCHOR));
    expect(value.level).toBeGreaterThanOrEqual(20);
    expect(value.level).toBeLessThanOrEqual(100);
    expect(value.connected).toBe(true);
    expect(value.charging).toBe(false);
    expect(value.history).toHaveLength(14);
    expect(value.history[0]?.date).toBe(addDays(ANCHOR, -13));
    expect(value.history.at(-1)?.value).toBe(value.level);
    expect(value.daysLeft).toBe(Math.floor(value.level / value.drainPerDay));
    expect(value.lastFullCharge).not.toBeNull();
  });

  it('keeps gaps in the history null instead of borrowing a neighbour', () => {
    const value = okValue(batteryView(post, dayOf(post, 60).date));
    const nulls = value.history.filter((point) => point.value === null);
    expect(nulls).toHaveLength(3);
    expect(nulls.map((point) => point.date)).toEqual([
      dayOf(post, 57).date,
      dayOf(post, 58).date,
      dayOf(post, 59).date,
    ]);
  });

  it('stays available on the pre-sync anchor and reports the strap as connected', () => {
    const before = okValue(batteryView(pre, ANCHOR));
    expect(before.connected).toBe(true);
    expect(before).toEqual(okValue(batteryView(post, ANCHOR)));
  });

  it('has no data on a strap-off day', () => {
    expect(batteryView(post, dayOf(post, STRAP_OFF_INDEX).date)).toEqual({ status: 'no_data' });
  });

  it('gives the same levels for the same day index under another anchor', () => {
    const value = okValue(batteryView(shifted, addDays(ANCHOR, 31)));
    const original = okValue(batteryView(post, ANCHOR));
    expect(value.level).toBe(original.level);
    expect(value.history.map((point) => point.value)).toEqual(
      original.history.map((point) => point.value),
    );
  });
});
