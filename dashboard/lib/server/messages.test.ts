import { describe, expect, it } from 'vitest';
import { loadedText, waitText } from './messages';

describe('waitText', () => {
  it.each([
    [1, 'Try again in 1 second.'],
    [45, 'Try again in 45 seconds.'],
    [59, 'Try again in 59 seconds.'],
    [60, 'Try again in 1 minute.'],
    [61, 'Try again in 2 minutes.'],
    [120, 'Try again in 2 minutes.'],
    [null, 'Try again later.'],
  ])('says %j seconds as %j', (seconds, text) => {
    expect(waitText(seconds)).toBe(text);
  });
});

describe('loadedText', () => {
  const now = new Date('2026-12-23T06:00:00Z');

  it.each([
    ['2026-12-23T03:42:00Z', '09:12'],
    // 00:10 IST on the 23rd, still the 22nd in UTC.
    ['2026-12-22T18:40:00Z', '00:10'],
    ['2026-12-22T03:42:00Z', '22 Dec, 09:12'],
  ])('says %s as %j', (time, text) => {
    expect(loadedText(Date.parse(time), now)).toBe(text);
  });
});
