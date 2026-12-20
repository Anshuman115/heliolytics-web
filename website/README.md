# Heliolytics product website

Standalone Next.js (App Router) site, statically exported. It has its own `package.json`, lockfile, TypeScript, lint and test setup, and imports nothing from the dashboard in the repository root.

## Commands

Node 24 and npm.

```bash
npm ci               # install from the lockfile
npm run dev          # dev server
npm run lint         # eslint (Next rules)
npm run typecheck    # next typegen + tsc
npm test             # Vitest (unit tests, theme and component conformance)
npm run build        # static export to out/
npx serve out        # serve the export with any static server
npm run test:e2e     # Playwright against out/ (build first; run `npx playwright install chromium` once)
```

`out/` holds `index.html`, `self-hosting/index.html` and `404.html`; any static host that serves `404.html` for unknown paths works.

The demo data anchor date is set at build time: `NEXT_PUBLIC_DEMO_ANCHOR` is today's date in IST (`YYYY-MM-DD`). Set `DEMO_ANCHOR=YYYY-MM-DD` to override it for a build.

## Theme

`lib/theme/tokens.ts` is the single source of colours (dark, tones "on" and "off"), type scale, spacing and radii. The root layout writes CSS custom properties from it (`tokensToCss()`); Tailwind utilities and every shadcn variable read those. Change a value in that one file only.

## Links

`lib/links.ts` holds the verified external URLs, homepage section ids and guide step anchors. Navigation and footer read from it.

## Branding

The brand assets come from the owner's `heliolytics-brand-assets.zip` and live in `public/branding/`. `logos/` holds the eight supplied SVGs byte for byte; `web/` holds the 16 and 32 px favicons, the 192 and 512 px app icons and the maskable 512 px icon.

`logos/symbol.svg` and `logos/wordmark.svg` are the supplied `-dark` exports with the single full-size background `<rect>` removed. Every path is unchanged, so the mark sits on a dark surface without a box around it, which is what `variant="color"` uses. `lib/brand.test.ts` pins both derivations and checks that no logo embeds a bitmap.

All logo paths are known only to `components/brand/brand.tsx`:

```tsx
<Brand kind="wordmark" height={22} />                 // colour mark, default
<Brand kind="symbol" variant="dark" height={40} />    // supplied on-background export
<Brand kind="symbol" decorative height={18} />        // no accessible name
```

`kind` is `symbol` or `wordmark`; `variant` is `color` (default), `dark`, `light`, `white` or `black`; width follows the SVG aspect ratio; `alt` is the `title` (default `Heliolytics`) unless `decorative`. The component renders one `next/image`, so there are no wrapper backgrounds, borders or padding.

Browser assets use Next's file conventions: `app/favicon.ico`, `app/icon.svg`, `app/apple-icon.png` and `app/manifest.ts`, with the 16 and 32 px PNGs also declared in `metadata.icons`. The Open Graph card is a committed 1200x630 `app/opengraph-image.png`, rendered once from the wordmark on charcoal by `node scripts/render-og-image.mjs` (rerun it if the composition or the wordmark changes); `app/opengraph-image.alt.txt` holds its alt text and the Twitter card uses the same image. The supplied `social/social-preview.png` is not used: its text rendered as blank blocks in the supplied export.

## Components

Installed once with the shadcn CLI (registries in `components.json`), restyled to the tokens, and placed in `components/`. Vendored files keep to the upstream code so they can be diffed against it. Files marked "Commons Clause" may be used as part of this website only; do not sell or redistribute them on their own.

| Name | Folder | Source | Registry id | License |
|---|---|---|---|---|
| Button | ui | https://ui.shadcn.com/docs/components/button | `@shadcn/button` | MIT |
| Tabs | ui | https://ui.shadcn.com/docs/components/tabs | `@shadcn/tabs` | MIT |
| Toggle Group, Toggle | ui | https://ui.shadcn.com/docs/components/toggle-group | `@shadcn/toggle-group` | MIT |
| Tooltip | ui | https://ui.shadcn.com/docs/components/tooltip | `@shadcn/tooltip` | MIT |
| Sheet | ui | https://ui.shadcn.com/docs/components/sheet | `@shadcn/sheet` | MIT |
| Scroll Area | ui | https://ui.shadcn.com/docs/components/scroll-area | `@shadcn/scroll-area` | MIT |
| Chart, Card | ui | https://ui.shadcn.com/docs/components/chart | `@shadcn/chart` | MIT |
| Accordion | ui | https://ui.shadcn.com/docs/components/accordion | `@shadcn/accordion` | MIT |
| Progress | ui | https://ui.shadcn.com/docs/components/progress | `@shadcn/progress` | MIT |
| Switch | ui | https://ui.shadcn.com/docs/components/switch | `@shadcn/switch` | MIT |
| Input | ui | https://ui.shadcn.com/docs/components/input | `@shadcn/input` | MIT |
| Table | ui | https://ui.shadcn.com/docs/components/table | `@shadcn/table` | MIT |
| Calendar | ui | https://ui.shadcn.com/docs/components/calendar | `@shadcn/calendar` | MIT |
| Select (dependency of Code Block) | ui | https://ui.shadcn.com/docs/components/select | `@shadcn/select` | MIT |
| Light Rays | effects | https://magicui.design/docs/components/light-rays | `@magicui/light-rays` | MIT |
| Dot Pattern | effects | https://magicui.design/docs/components/dot-pattern | `@magicui/dot-pattern` | MIT |
| Noise Texture | effects | https://magicui.design/docs/components/noise-texture | `@magicui/noise-texture` | MIT |
| Backlight | effects | https://magicui.design/docs/components/backlight | `@magicui/backlight` | MIT |
| Border Beam | effects | https://magicui.design/docs/components/border-beam | `@magicui/border-beam` | MIT |
| Magic Card | effects | https://magicui.design/docs/components/magic-card | `@magicui/magic-card` | MIT |
| Progressive Blur | effects | https://magicui.design/docs/components/progressive-blur | `@magicui/progressive-blur` | MIT |
| Animated Beam | effects | https://magicui.design/docs/components/animated-beam | `@magicui/animated-beam` | MIT |
| Dot Grid (`dot-grid.tsx`) | effects | https://reactbits.dev/backgrounds/dot-grid | `@react-bits/DotGrid-TS-TW` | MIT + Commons Clause |
| Blur Fade | motion | https://magicui.design/docs/components/blur-fade | `@magicui/blur-fade` | MIT |
| Animated List | motion | https://magicui.design/docs/components/animated-list | `@magicui/animated-list` | MIT |
| Scroll Progress | motion | https://magicui.design/docs/components/scroll-progress | `@magicui/scroll-progress` | MIT |
| Text Effect | motion | https://motion-primitives.com/docs/text-effect | `@motion-primitives/text-effect` | MIT |
| Sliding Number | motion | https://motion-primitives.com/docs/sliding-number | `@motion-primitives/sliding-number` | MIT |
| Transition Panel | motion | https://motion-primitives.com/docs/transition-panel | `@motion-primitives/transition-panel` | MIT |
| Animated Background | motion | https://motion-primitives.com/docs/animated-background | `@motion-primitives/animated-background` | MIT |
| iPhone | device | https://magicui.design/docs/components/iphone | `@magicui/iphone` | MIT |
| Contribution Graph | charts | https://www.kibo-ui.com/components/contribution-graph | `@kibo-ui/contribution-graph` | MIT |
| Mini Calendar | charts | https://www.kibo-ui.com/components/mini-calendar | `@kibo-ui/mini-calendar` | MIT |
| Chart Frame (`chart-frame.tsx`) | charts | Custom (this site) | — | — |
| Hypnogram (`hypnogram.tsx`) | charts | Custom (this site) | — | — |
| Snippet | docs | https://www.kibo-ui.com/components/snippet | `@kibo-ui/snippet` | MIT |
| Code Block (`code-block.tsx`, `code-block-server.tsx`, `code-highlight.ts`) | docs | https://www.kibo-ui.com/components/code-block | `@kibo-ui/code-block` | MIT |
| File Tree | docs | https://magicui.design/docs/components/file-tree | `@magicui/file-tree` | MIT |
| Terminal | docs | https://magicui.design/docs/components/terminal | `@magicui/terminal` | MIT |
| Table of Contents (`toc.tsx`) | docs | https://21st.dev/@mohammadshehadeh/components/toc | 21st id `18113` | MIT (hirael) |
| Features With Panel (`features-with-panel.tsx`) | sections | https://21st.dev/@scrollxui/components/features-with-panel | 21st id `29767` | MIT + Commons Clause (ScrollX UI) |

Adaptations made at install: shadcn CSS variables resolve to Heliolytics tokens; upstream default colours in Border Beam, Animated Beam, Magic Card, Light Rays, Dot Grid and Scroll Progress are token-backed; Code Block has no `react-icons` icon map, highlights only bash, dotenv, json and yaml, and uses a theme built from the tokens (the server variant highlights at build time).

Custom components: `charts/chart-frame.tsx` (the shared chart card and tooltip around the installed shadcn Chart), `charts/hypnogram.tsx` (the sleep-stage strip), and `icons/icon-tile.tsx` (40x40, radius 13, `well` fill, 20 px Lucide icon in `acx`). Site chrome is in `components/site/` and the homepage sections in `components/home/`.

## Fonts

Space Grotesk, Space Mono and Caveat, self-hosted from `app/fonts/` (SIL Open Font License; license texts alongside the files).
