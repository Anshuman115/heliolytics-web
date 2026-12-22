// Renders the 1200x630 social card once into app/opengraph-image.png.
// Run after changing the composition or the wordmark: node scripts/render-og-image.mjs
// `next/og` is the ImageResponse implementation Next uses; importing it directly needs no new dependency.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { ImageResponse } from 'next/og.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const wordmark = `data:image/svg+xml;base64,${readFileSync(join(root, '../shared/components/brand/logos/wordmark.svg')).toString('base64')}`;

const image = new ImageResponse(
  h(
    'div',
    {
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#121310',
      },
    },
    h('img', { src: wordmark, width: 398, height: 64, alt: '' }),
    h('div', { style: { marginTop: 44, color: '#ECEBDF', fontSize: 32, letterSpacing: -0.4 } }, 'Self-hosted health analytics for the Amazfit Helio Strap'),
  ),
  { width: 1200, height: 630 },
);

const png = Buffer.from(await image.arrayBuffer());
writeFileSync(join(root, 'app/opengraph-image.png'), png);
console.log(`app/opengraph-image.png (${png.length} bytes)`);
