# Heliolytics dashboard

The browser dashboard for a Heliolytics server, `dashboard-heliolytics.anshuman115.in`. It shows the server's data on the Overview, Sleep, Activity and Vitals tabs. It only reads.

It is a static export with no backend of its own. The browser calls the owner's server directly over https, so health data does not pass through the dashboard's host.

## Routes

| Route | Shows |
|---|---|
| `/` | First screen: connect a server or open the demo |
| `/connect/` | Server URL and password form |
| `/dashboard/` | The owner's data. Needs a sign-in |
| `/demo/` | Sample data, no server |

A signed-in browser goes from `/` and `/connect/` to `/dashboard/`.

## What the browser stores

One `localStorage` entry, `heliolytics.server`: the server's address, its ID and a read-only token. Signing out keeps only the address, to fill the form again. The password and health data are not stored.

## Page views

`components/page-views.tsx` counts page views in a self-hosted [Rybbit](https://rybbit.com), through `heartbeat.anshuman115.in/beat`. Each one holds the page's path, the referrer, the browser language and the screen size. It never holds health data, the server's address or the sign-in, and there is no session recording. Rybbit's own script is not loaded.

It is on only in a production build with `NEXT_PUBLIC_RYBBIT_SITE_ID` set, so your own copy of the dashboard sends nothing.

## Layout

| Folder | Holds |
|---|---|
| `app/` | Routes and layouts |
| `components/` | The form, the dashboard views and the hooks that load server data |
| `lib/` | `demo.ts`, the sample data |
| `lib/server/` | Server calls, sign-in storage, response mapping and messages |
| `scripts/` | The content security policy step of the build |
| `public/` | `_headers`, the response headers |
| `e2e/` | Browser tests against a fake server |

Cards, charts, theme and demo data come from [`shared/`](../shared/).

## Commands

Node 24 and npm. Install once at the repository root with `npm ci`, then run these in `dashboard/`.

```bash
npm run dev          # dev server on port 3001
npm run lint         # eslint
npm run typecheck    # next typegen + tsc
npm test             # unit tests
npm run build        # static export to out/, then the content security policy
npx playwright install chromium   # once
npm run test:e2e     # browser tests against out/ (build first), port 4322
```

Deploying is in the [root README](../README.md#deploy-on-cloudflare).

## Content security policy

`scripts/add-csp.mjs` runs after `next build` and writes a policy into every page in `out/`. It allows the dashboard's own files, that page's inline scripts by hash, inline styles, data images and https connections. It is a meta tag and not a header because Cloudflare limits a header line to 2,000 characters and the script hashes differ per page. `public/_headers` adds the headers that do not differ, including the framing ban. The dev server has no policy.

## Server address

The server accepts `https://dashboard-heliolytics.anshuman115.in`. A copy of the dashboard at another address must be listed in `DASHBOARD_ORIGINS` on the server: see [Your own dashboard](https://github.com/Anshuman115/heliolytics/blob/main/docs/features/self-hosting.md#your-own-dashboard).

## Try it against a local server

The form takes only https addresses, so a local server needs an https proxy in front of it.

1. Run the server from the [backend repository](https://github.com/Anshuman115/heliolytics) with `DASHBOARD_ORIGINS=http://localhost:3001`. Its README and [Authentication](https://github.com/Anshuman115/heliolytics/blob/main/docs/features/auth-and-security.md) list the database setup, the settings and how to set the password. It listens on port 8080.
2. Put https in front of it, for example with [Caddy](https://caddyserver.com): `caddy reverse-proxy --from localhost:8443 --to localhost:8080`. The browser must trust Caddy's local certificate (`caddy trust`).
3. Run `npm run dev` here, open `http://localhost:3001/connect/` and enter `https://localhost:8443`.

The browser tests need no server: they fake one.
