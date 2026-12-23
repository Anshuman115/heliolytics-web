import { describe, expect, it } from 'vitest';
import { tokens, tokensToCss } from '@shared/lib/theme/tokens';

describe('tokensToCss', () => {
  const css = tokensToCss();

  it('emits every colour of both tones', () => {
    for (const [tone, set] of Object.entries(tokens.colors)) {
      const block = tone === 'on' ? css.split('[data-tone="off"]')[0] : css.split('[data-tone="off"]')[1];
      for (const [name, value] of Object.entries(set)) {
        expect(block).toContain(`--${name}:${value};`);
      }
    }
  });

  it('maps every shadcn variable to a Heliolytics colour variable', () => {
    for (const [name, target] of Object.entries(tokens.shadcn)) {
      expect(tokens.colors.on).toHaveProperty(target);
      if (name === target) expect(css).not.toContain(`--${name}:var(--${name});`);
      else expect(css).toContain(`--${name}:var(--${target});`);
    }
  });

  it('keeps the app radii', () => {
    expect(css).toContain('--r-card:26px;');
    expect(css).toContain('--r-tile:14px;');
    expect(css).toContain('--r-toggle:13px;');
    expect(css).toContain('--r-button:18px;');
    expect(css).toContain('--r-pill:999px;');
  });
});
