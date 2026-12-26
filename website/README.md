# Heliolytics product website

Next.js (App Router) site, statically exported. It is one workspace of this repository (see the [root README](../README.md)), with its own TypeScript, lint and test setup. It shares theme tokens, base styles, fonts, the logo, the dashboard cards with their charts and the demo data with the browser [dashboard](../dashboard/README.md) through `@shared/*`.

The site is the homepage (hero, dashboard and phone replicas, capabilities, architecture, self-hosting summary), the self-hosting guide at `/self-hosting/`, and a 404 page. The header and the guide link to the dashboard. Everything is sample data: no backend, account or strap. The only outside request is the visit analytics script (see [Analytics](#analytics)).

## Provenance

The replicas follow this commit:

| Source | Branch | Commit | What reads it |
|---|---|---|---|
| App (`heliolytics-app`) | `upgrades-v4` | `22c1bd19` | Dashboard and phone replicas: screens, rows, copy and health rules |

Re-check the app commit before a release: the phone replica follows the app's visible copy, and a renamed row or entry makes the replica stale.

## Commands

Node 24 and npm. Install once at the repository root with `npm ci`, then run these in `website/`.

```bash
npm run dev          # dev server
npm run lint         # eslint (Next rules)
npm run typecheck    # next typegen + tsc
npm test             # Vitest (unit tests, theme and component conformance)
npm run build        # static export to out/
npx serve out        # serve the export with any static server
npx playwright install chromium   # once, for the journeys below
npm run test:e2e     # Playwright against out/ (build first)
```

`out/` holds `index.html`, `self-hosting/index.html` and `404.html`; any static host that serves `404.html` for unknown paths works.

The guide text is in `lib/guide/content.ts`. Its commands and messages come from the backend's `selfhost/` files, the app and `dashboard/lib/server/messages.ts`, so change it together with them.

The demo data anchor date is set at build time: `NEXT_PUBLIC_DEMO_ANCHOR` is today's date in IST (`YYYY-MM-DD`). Set `DEMO_ANCHOR=YYYY-MM-DD` to override it for a build.

## Hosting

The site runs on Cloudflare Workers static assets at `heliolytics.anshuman115.in`. `wrangler.jsonc` holds the domain and the 404 page, `public/_headers` the response headers. In the Cloudflare dashboard the repository is connected under Workers Builds:

| Setting | Value |
|---|---|
| Production branch | `main` |
| Root directory | `website` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

Every push to `main` then builds and deploys. To deploy by hand, run the last two commands in `website/`. The dependencies come from the root lockfile.

## Analytics

Visits go to a self-hosted [Rybbit](https://rybbit.com) through `heartbeat.anshuman115.in/beat`. Set the site's ID in `NEXT_PUBLIC_RYBBIT_SITE_ID` under the Workers Builds build variables. `components/site/rybbit-script.tsx` adds the script to production builds only; without the variable nothing loads.

## Theme

Paths starting with `shared/` are from the repository root; the others are inside `website/`.

`shared/lib/theme/tokens.ts` is the single source of colours (dark, tones "on" and "off"), type scale, spacing and radii. The root layout writes CSS custom properties from it (`tokensToCss()`); Tailwind utilities and every shadcn variable read those. Change a value in that one file only.

## Links

`lib/links.ts` holds the verified external URLs, homepage section ids and guide step anchors. Navigation and footer read from it.

## Branding

The brand assets come from the owner's `heliolytics-brand-assets.zip` and live in two places. `shared/components/brand/logos/` holds the eight supplied SVGs byte for byte and the two derived ones; `public/branding/web/` holds the 16 and 32 px favicons, the 192 and 512 px app icons and the maskable 512 px icon.

`symbol.svg` and `wordmark.svg` are the supplied `-dark` exports with the single full-size background `<rect>` removed. Every path is unchanged, so the mark sits on a dark surface without a box around it, which is what `variant="color"` uses. `shared/lib/brand.test.ts` pins both derivations and checks that no logo embeds a bitmap.

The logo files are imported only by `shared/components/brand/brand.tsx`, so each site serves its own hashed copy under `/_next/static/media/`:

```tsx
<Brand kind="wordmark" height={22} />                 // colour mark, default
<Brand kind="symbol" variant="dark" height={40} />    // supplied on-background export
<Brand kind="symbol" decorative height={18} />        // no accessible name
```

`kind` is `symbol` or `wordmark`; `variant` is `color` (default), `dark`, `light`, `white` or `black`; width follows the SVG aspect ratio; `alt` is the `title` (default `Heliolytics`) unless `decorative`. The component renders one `next/image`, so there are no wrapper backgrounds, borders or padding.

Browser assets use Next's file conventions: `app/favicon.ico`, `app/icon.svg`, `app/apple-icon.png` and `app/manifest.ts`, with the 16 and 32 px PNGs also declared in `metadata.icons`. The Open Graph card is a committed 1200x630 `app/opengraph-image.png`, rendered once from the wordmark on charcoal by `node scripts/render-og-image.mjs` (rerun it if the composition or the wordmark changes); `app/opengraph-image.alt.txt` holds its alt text and the Twitter card uses the same image. The supplied `social/social-preview.png` is not used: its text rendered as blank blocks in the supplied export.

## Components

Installed once with the shadcn CLI (registries in `components.json`), restyled to the tokens, and placed in `components/`, or in `shared/components/` when the dashboard uses them too (button, chart, input, progress, scroll area, tabs, toggle group, tooltip, mini calendar, animated background, sliding number, transition panel). Vendored files keep to the upstream code so they can be diffed against it. Files marked "Commons Clause" may be used as part of this website only; do not sell or redistribute them on their own.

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
| Sliding Number | motion | https://motion-primitives.com/docs/sliding-number | `@motion-primitives/sliding-number` | MIT |
| Transition Panel | motion | https://motion-primitives.com/docs/transition-panel | `@motion-primitives/transition-panel` | MIT |
| Animated Background | motion | https://motion-primitives.com/docs/animated-background | `@motion-primitives/animated-background` | MIT |
| iPhone | device | https://magicui.design/docs/components/iphone | `@magicui/iphone` | MIT |
| Contribution Graph | charts | https://www.kibo-ui.com/components/contribution-graph | `@kibo-ui/contribution-graph` | MIT |
| Mini Calendar | charts | https://www.kibo-ui.com/components/mini-calendar | `@kibo-ui/mini-calendar` | MIT |
| Chart Frame (`chart-frame.tsx`) | charts | Custom (this site) | — | — |
| Hypnogram (`hypnogram.tsx`) | charts | Custom (this site) | — | — |
| Snippet | docs | https://www.kibo-ui.com/components/snippet | `@kibo-ui/snippet` | MIT |
| Terminal | docs | https://magicui.design/docs/components/terminal | `@magicui/terminal` | MIT |
| Table of Contents (`toc.tsx`) | docs | https://21st.dev/@mohammadshehadeh/components/toc | 21st id `18113` | MIT (hirael) |
| Features With Panel (`features-with-panel.tsx`) | sections | https://21st.dev/@scrollxui/components/features-with-panel | 21st id `29767` | MIT + Commons Clause (ScrollX UI) |
| 30-dot grid (`shared/components/dots/thirty-dots.tsx`; its dot is `dot.tsx` beside it) | dots | Custom (this site) | — | — |
| Dot digits (`dot-digits.tsx`) | dots | Custom (this site) | — | — |
| Icon tile (`icon-tile.tsx`) | icons | Custom (this site) | — | — |
| Brand (`brand.tsx`) | brand | Custom (this site); renders the owner's supplied logo files | — | — |

Adaptations made in place:

- shadcn CSS variables resolve to Heliolytics tokens; upstream default colours in Border Beam, Animated Beam, Magic Card, Light Rays, Dot Grid and Scroll Progress are token-backed.
- iPhone: the upstream frame takes only `src`/`videoSrc` and is `pointer-events-none`. It gains a `screen` children slot over the screen rect, so the live phone keeps pointer events, its own scroll container and the screen radius; the frame keeps its 433x882 geometry and is clipped away from the slot.
- Sheet: gains a `container` prop, so a phone sheet portals into the phone screen instead of the document body.
- Snippet: gains the clipboard-denied fallback (the block's text is selected and "Clipboard denied. Text selected." shows), so a copy still works without the Clipboard API.
- Features With Panel: keeps the upstream scrolling list with its sticky panel, but the panel is the one live phone (no image swap), the items are the phone-section descriptions that select screens, and the list becomes a horizontal selector on small screens.
- Tabs and Table: the tab panel and the table's scroll container take a visible focus ring, and the table container takes focus so it scrolls by keyboard.

Custom components: `shared/components/charts/chart-frame.tsx` (the shared chart card and tooltip around the installed shadcn Chart), `shared/components/charts/chart-card.tsx` and `charts/chart-preview.tsx` (the same card without the chart library, plus the static SVG each capability chart shows until its module loads), `charts/lazy-chart.tsx` (mounts a chart module once its card comes near the viewport), `shared/components/charts/hypnogram.tsx` (the sleep-stage strip; Recharts has no hypnogram), `shared/components/icons/icon-tile.tsx` (40x40, radius 13, `well` fill, 20 px Lucide icon in `acx`), `shared/components/dots/` (the app's 30-dot grid and 3x5 dot digits), and `shared/components/brand/` (the one owner of the logo files; see Branding). `lib/use-near-view.ts` is the one loader for modules that must stay off the first request (capability charts, phone screen groups, the diagram's beams, the typed terminal and the dashboard replica). Demo data, the sync reducer, the shared store, the health views and the replica screens are product code, listed in `lib/` and `components/phone/`. Site chrome is in `components/site/` and the homepage sections in `components/home/`.

Every component above is free and MIT or MIT + Commons Clause; none is paid, and `@magicui`, `@shadcn`, `@motion-primitives`, `@kibo-ui`, React Bits and the two 21st items are the only sources. `lib/conformance.test.ts` pins the list: it fails if a foundation folder holds a file outside the table or an upstream default colour survives.

## Fonts

Space Grotesk (400, 500, 600, 700), Space Mono (400, 700) and Caveat (400, 700), self-hosted from `shared/fonts/` (SIL Open Font License; license texts alongside the files). `shared/fonts/index.ts` loads them with `next/font/local` and defines the `--font-grotesk`, `--font-spacemono` and `--font-caveat` variables. The Grotesk faces carry the hero copy, so they preload; Space Mono and Caveat set `preload: false` because their first text is below the fold.

The files are per-weight static instances from the Google Fonts releases, subset per family with fontTools (`pip install fonttools brotli`) and written as WOFF2 with the layout features and hinting kept. Regenerate one weight with:

```bash
pyftsubset SpaceGrotesk-Regular.ttf \
  --flavor=woff2 \
  --layout-features='*' \
  --unicodes='U+0020-007E,U+00A0-00FF,U+2007-200B,U+2010,U+2012-2015,U+2018-201A,U+201C-201E,U+2020-2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+2052,U+2190-2193,U+2212,U+2248' \
  --output-file=SpaceGrotesk-Regular.woff2
```

The four Grotesk weights share that list. Space Mono drops the space/punctuation block and the single U+2010 (its dashes are U+2013-U+2014):

```bash
pyftsubset SpaceMono-Regular.ttf \
  --flavor=woff2 \
  --layout-features='*' \
  --unicodes='U+0020-007E,U+00A0-00AC,U+00AE-00FF,U+2013-2014,U+2018-201A,U+201C-201E,U+2020-2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+2190-2193,U+2212,U+2248' \
  --output-file=SpaceMono-Regular.woff2
```

Caveat keeps the punctuation but no arrows or U+2007-U+200B:

```bash
pyftsubset Caveat-Regular.ttf \
  --flavor=woff2 \
  --layout-features='*' \
  --unicodes='U+0020-007E,U+00A0-00FF,U+2010,U+2013-2014,U+2018-201A,U+201C-201E,U+2020-2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+2052,U+2212,U+2248' \
  --output-file=Caveat-Regular.woff2
```

The subset sizes are 14-16 kB per Grotesk weight, 18-19 kB per Space Mono weight and 48-51 kB per Caveat weight. Adding a character to the site's copy means adding its codepoint to the family's list; a glyph missing from the subset falls back to the system font.

## Known limitations

- Sample data only. The demo data is generated by a seeded module anchored to the build date in IST, so a rebuild on a later day moves every date; the values never come from a real strap or server.
- The sync always succeeds, stage by stage; failures are documented in the guide's troubleshooting instead of being staged on the homepage.
- The phone replica is tiered: Today, Trends, You and the detail screens are interactive; layout-only screens (Tier 2) keep their rows but their actions say "Actions work in the installed app."; first-run setup, strap alarm and heart-alert pages and Zepp sign-in are not drawn.
- Number style (Dots) and the reduced-motion answer live for the visit only; settings are not persisted, and the site ships no light theme.
- The site is a static export with no server: the 404 page is a file (`out/404.html`), so the host must serve it for unknown paths.
