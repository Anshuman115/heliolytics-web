import { describe, expect, it } from 'vitest';
import { GUIDE_SECTIONS } from './content';
import { GUIDE_STEPS } from '../links';

describe('guide', () => {
  it('starts with the numbered steps the links point to', () => {
    expect(GUIDE_SECTIONS.slice(0, GUIDE_STEPS.length).map(({ id }) => id)).toEqual(GUIDE_STEPS.map(({ id }) => id));
  });
});
