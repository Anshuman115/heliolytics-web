# Heliolytics Web

The web front ends of Heliolytics. Both sites build to static files.

| Folder | What it is |
|---|---|
| `website/` | Public product website, `heliolytics.anshuman115.in`. See [website/README.md](website/README.md). |
| `dashboard/` | Browser dashboard, `dashboard-heliolytics.anshuman115.in`. Routes: `/` (first screen), `/connect/` (server form), `/dashboard/` (the owner's data), `/demo/` (sample data). See [dashboard/README.md](dashboard/README.md). |
| `shared/` | Code both sites use: theme tokens, base styles, fonts, the logo, the dashboard cards with their charts and UI parts, the health day types the cards take, and the demo data. The demo store lives in `website/`. Imported as `@shared/*`; files in it never import from a site. |

## Setup

Node 24 (`.nvmrc`) and npm. One install at the root serves all three folders.

```bash
npm ci
```

## Run, check and build

All commands run at the repository root.

| Task | Website | Dashboard |
|---|---|---|
| Dev server | `npm run dev -w website` (port 3000) | `npm run dev -w dashboard` (port 3001) |
| Typecheck | `npm run typecheck -w website` | `npm run typecheck -w dashboard` |
| Lint | `npm run lint -w website` | `npm run lint -w dashboard` |
| Unit tests | `npm test -w website` | `npm test -w dashboard` |
| Browser tests | `npm run test:e2e -w website` (port 4321) | `npm run test:e2e -w dashboard` (port 4322) |
| Build | `npm run build -w website` | `npm run build -w dashboard` |
| Output | `website/out/` | `dashboard/out/` |

`npm run check` runs typecheck, lint and unit tests in all three folders. `npm run build` builds both sites. For `shared/` alone, use `-w shared`.

Browser tests run against the build. Run `npx playwright install chromium` once, and build a site before testing it.

A folder declares every package it imports. Each site compiles the shared files itself, so a site also declares what `shared/` imports. Keep one version range per package across the folders.

## Deploy on Cloudflare

Each site is its own Cloudflare Worker with static assets, connected to this repository under Workers Builds. A push to the production branch builds and deploys it. To deploy by hand, run the build command and then the deploy command in the site's folder.

| Setting | Website (exists) | Dashboard (to create) |
|---|---|---|
| Worker name | `heliolytics-website` | `heliolytics-dashboard` |
| Production branch | `main` | `main` |
| Root directory | `website` | `dashboard` |
| Build command | `npm run build` | `npm run build` |
| Deploy command | `npx wrangler deploy` | `npx wrangler deploy` |
| Build watch paths | default (`*`) | default (`*`) |
| Build variables | none | none |

The website settings do not change. Cloudflare installs from inside the root directory, and npm then uses the root `package.json` and lockfile. Each folder's `.node-version` sets Node, its `wrangler.jsonc` sets the domain and `public/_headers` sets the response headers.

Keep the watch paths at the default: a change in `shared/` or in the root lockfile affects both sites.

[Apache License 2.0](LICENSE).
