/**
 * The lowest and highest value in a series, plus how many points carry a
 * value. Gaps stay gaps: a null point is skipped, never treated as zero.
 */
import type { SeriesPoint } from '@shared/lib/views/types';

export type SeriesRange = { min: number; max: number; withData: number };

export function seriesRange(points: readonly SeriesPoint[]): SeriesRange | null {
  let min: number | null = null;
  let max: number | null = null;
  let withData = 0;
  for (const point of points) {
    if (point.value === null) continue;
    withData += 1;
    if (min === null || point.value < min) min = point.value;
    if (max === null || point.value > max) max = point.value;
  }
  return min === null || max === null ? null : { min, max, withData };
}
