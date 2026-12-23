import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const LOGOS = fileURLToPath(new URL('../components/brand/logos', import.meta.url));

const DERIVED = [
  { file: 'symbol.svg', source: 'symbol-dark.svg', rect: '<rect width="512" height="512" fill="#121310"/>' },
  { file: 'wordmark.svg', source: 'wordmark-dark.svg', rect: '<rect width="1180.7" height="190" fill="#121310"/>' },
];

describe('brand logos', () => {
  it.each(DERIVED)('$file is $source with only its background rect removed', ({ file, source, rect }) => {
    const original = readFileSync(join(LOGOS, source), 'utf8');
    expect(original).toContain(rect);
    expect(readFileSync(join(LOGOS, file), 'utf8')).toBe(original.replace(rect, ''));
  });

  it('embeds no bitmaps in any logo', () => {
    const files = readdirSync(LOGOS).filter((name) => name.endsWith('.svg'));
    expect(files.length).toBe(DERIVED.length + 8);
    for (const name of files) expect(readFileSync(join(LOGOS, name), 'utf8')).not.toContain('<image');
  });
});
