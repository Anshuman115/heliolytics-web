import { describe, expect, it } from 'vitest';
import { waitText } from './messages';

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
