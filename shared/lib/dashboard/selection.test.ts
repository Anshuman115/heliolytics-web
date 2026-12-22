import { describe, expect, it } from 'vitest';
import { selectRange, stepWindow, type DashboardSelection } from './selection';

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
