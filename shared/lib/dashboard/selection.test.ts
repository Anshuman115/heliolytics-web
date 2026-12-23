import { describe, expect, it } from 'vitest';
import { keepInside, selectRange, stepWindow, type DashboardSelection } from './selection';

const FIRST = '2026-12-11';
const LATEST = '2026-12-20';
const start: DashboardSelection = { tab: 'overview', day: LATEST, range: 7, windowEnd: LATEST };

describe('a history shorter than the range', () => {
  it('never moves the window past the latest day', () => {
    const month = selectRange(start, 30, FIRST, LATEST);
    expect(month).toMatchObject({ range: 30, day: LATEST, windowEnd: LATEST });
    expect(stepWindow(month, 'prev', FIRST, LATEST)).toBe(month);
    expect(stepWindow(month, 'next', FIRST, LATEST)).toBe(month);
  });

  it('still steps back by a week when the week fits', () => {
    expect(stepWindow(start, 'prev', FIRST, LATEST)).toMatchObject({ day: '2026-12-17', windowEnd: '2026-12-17' });
  });
});

describe('a full history that moves on by a day', () => {
  const oldest: DashboardSelection = { tab: 'overview', day: FIRST, range: 7, windowEnd: '2026-12-17' };

  it('keeps the day and the window on days it still has', () => {
    expect(keepInside(oldest, '2026-12-12', '2026-12-21')).toMatchObject({ day: '2026-12-12', windowEnd: '2026-12-18' });
  });

  it('leaves a selection that is still inside', () => {
    expect(keepInside(start, '2026-12-12', '2026-12-21')).toBe(start);
  });
});
