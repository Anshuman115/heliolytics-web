import { describe, expect, it } from 'vitest';
import { coverageDays } from './metric-dots';
import type { MetricPoint } from './series';

function point(date: string, exists: boolean): MetricPoint {
  return { date, value: exists ? 80 : null, band: exists ? 'good' : null, exists };
}

describe('coverage dots', () => {
  it('fills the days the strap recorded and leaves a strap-off gap empty', () => {
    const days = coverageDays([
      point('2026-12-17', true),
      point('2026-12-18', false),
      point('2026-12-19', true),
      point('2026-12-20', false),
    ]);

    expect(days.map((day) => day.kind)).toEqual(['good', 'empty', 'good', 'empty']);
    expect(days.map((day) => day.label)).toEqual([
      '17 Dec, counted',
      '18 Dec, not counted',
      '19 Dec, counted',
      '20 Dec, not counted',
    ]);
    expect(days.map((day) => day.disabled)).toEqual([false, true, false, true]);
  });

  it('marks the last recorded day as today', () => {
    const days = coverageDays([point('2026-12-19', false), point('2026-12-20', true)]);
    expect(days.at(-1)?.kind).toBe('today');
    expect(days.at(-1)?.selected).toBe(true);
  });
});
