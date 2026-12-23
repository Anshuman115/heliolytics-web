import { describe, expect, it } from 'vitest';
import { recoveryBaselineView } from './recovery-baseline';
import { dayOf, okValue, post, shifted } from '@shared/lib/views/day/test-data';

const ANCHOR_INDEX = post.days.length - 3;

function scoresBefore(index: number): number[] {
  return post.days
    .slice(Math.max(0, index - 30), index)
    .flatMap((entry) =>
      entry.readiness.status === 'scored' && entry.readiness.score !== null ? [entry.readiness.score] : [],
    );
}

describe('recoveryBaselineView', () => {
  it('averages the scored nights of the preceding 30 days, excluding the selected day', () => {
    const day = dayOf(post, ANCHOR_INDEX);
    const value = okValue(recoveryBaselineView(post, day.date));
    const scores = scoresBefore(ANCHOR_INDEX);

    expect(value.nightsScored).toBe(scores.length);
    expect(value.average).toBe(Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length));
    expect(value.windowNights).toBe(30);
  });

  it('keeps the same numbers when the whole dataset moves to another anchor', () => {
    const day = dayOf(post, ANCHOR_INDEX);
    const moved = dayOf(shifted, ANCHOR_INDEX);
    expect(recoveryBaselineView(shifted, moved.date)).toEqual(recoveryBaselineView(post, day.date));
  });
});
