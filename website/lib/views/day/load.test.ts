import { describe, expect, it } from 'vitest';
import { loadView } from './load';
import { dayOf, okValue, post } from '@shared/lib/views/day/test-data';

describe('loadView', () => {
  it('returns the day load and the 30-day average of the known loads', () => {
    const index = post.days.length - 2;
    const day = dayOf(post, index);
    const value = okValue(loadView(post, day.date));
    const known = post.days
      .slice(Math.max(0, index - 29), index + 1)
      .flatMap((entry) => (entry.trimp === null ? [] : [entry.trimp]));
    const average = Math.round(known.reduce((sum, entry) => sum + entry, 0) / known.length);

    expect(value.trimp).toBe(day.trimp);
    expect(value.average).toBe(average);
    expect(value.bigDay).toBe(day.trimp !== null && day.trimp > average * 1.5);
  });

  it('has no data for a day outside the dataset', () => {
    expect(loadView(post, '1999-01-01')).toEqual({ status: 'no_data' });
  });
});
