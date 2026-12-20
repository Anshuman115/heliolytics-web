import { describe, expect, it } from 'vitest';
import { seriesRange } from './series-range';

describe('seriesRange', () => {
  it('reads the lowest and highest values and skips gaps', () => {
    expect(
      seriesRange([
        { date: '2026-01-01', value: 3 },
        { date: '2026-01-02', value: null },
        { date: '2026-01-03', value: 9 },
        { date: '2026-01-04', value: 5 },
      ]),
    ).toEqual({ min: 3, max: 9, withData: 3 });
  });

  it('keeps a single value as both ends', () => {
    expect(seriesRange([{ date: '2026-01-01', value: 42 }])).toEqual({
      min: 42,
      max: 42,
      withData: 1,
    });
  });

  it('returns null when the series has no value', () => {
    expect(seriesRange([])).toBeNull();
    expect(seriesRange([{ date: '2026-01-01', value: null }])).toBeNull();
  });
});
