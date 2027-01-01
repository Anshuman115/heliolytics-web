<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/images/wordmark-white.svg">
    <img src=".github/images/wordmark-black.svg" alt="Heliolytics" width="340">
  </picture>
</p>

<h3 align="center">The browser dashboard and website of Heliolytics</h3>

<p align="center">
  <a href="https://dashboard-heliolytics.anshuman115.in/demo/"><b>Try the demo</b></a> ·
  <a href="https://dashboard-heliolytics.anshuman115.in">Dashboard</a> ·
  <a href="https://heliolytics.anshuman115.in">Website</a>
</p>

<a href="https://dashboard-heliolytics.anshuman115.in/demo/"><img src=".github/images/dashboard.webp" alt="The Heliolytics dashboard with sample data"></a>

[Heliolytics](https://github.com/Anshuman115/heliolytics) is self-hosted health analytics for the Amazfit Helio Strap. This repository holds its two sites.

## The dashboard

Your recovery, sleep, workouts and vitals on a big screen, over the last 7 or 30 days.

1. [Set up your server](https://heliolytics.anshuman115.in/self-hosting/) and sync the [Android app](https://github.com/Anshuman115/heliolytics-app) once.
2. Open the [dashboard](https://dashboard-heliolytics.anshuman115.in) and choose **Connect your server**.
3. Enter the same address and password as in the app.

The page runs in your browser and talks straight to your server, so your health data never passes through this site. It can only read, and it does not keep your password. It needs server version 1.0.5 or later.

## The website

[heliolytics.anshuman115.in](https://heliolytics.anshuman115.in) explains the product and has the [setup guide](https://heliolytics.anshuman115.in/self-hosting/).

<a href="https://heliolytics.anshuman115.in"><img src=".github/images/website.webp" alt="The Heliolytics website"></a>

## Development

Both sites are Next.js apps that build to static files. You need Node 24.

```sh
npm ci
npm run dev -w dashboard   # http://localhost:3001
npm run dev -w website     # http://localhost:3000
npm run check              # types, lint and unit tests
npm run build              # both sites
```

| Folder | Holds |
|---|---|
| [`dashboard/`](dashboard/README.md) | The dashboard |
| [`website/`](website/README.md) | The website |
| `shared/` | Theme, fonts, logo, charts, cards and demo data. It never imports from a site |

Browser tests run against a build. Run `npx playwright install chromium` once, build a site, then run `npm run test:e2e -w dashboard` or `-w website`.

Each folder declares every package it imports, including what it uses through `shared/`. Keep one version of a package across the folders.

## Deploy on Cloudflare

Each site is its own Cloudflare Worker, connected to this repository. A push to `main` builds and deploys both.

| Setting | Website | Dashboard |
|---|---|---|
| Root directory | `website` | `dashboard` |
| Build command | `npm run build` | `npm run build` |
| Deploy command | `npx wrangler deploy` | `npx wrangler deploy` |

The one build variable is `NEXT_PUBLIC_RYBBIT_SITE_ID`, each site's ID in Rybbit. Without it that site has no analytics. Keep the build watch paths at `*`, because a change in `shared/` affects both sites. The domain is in each folder's `wrangler.jsonc`. If you host your own copy of the dashboard, [tell your server its address](https://github.com/Anshuman115/heliolytics/blob/main/docs/features/self-hosting.md#your-own-dashboard).

## The other repositories

- [heliolytics](https://github.com/Anshuman115/heliolytics): the server
- [heliolytics-app](https://github.com/Anshuman115/heliolytics-app): the Android app

## License

[Apache 2.0](LICENSE). Heliolytics is an independent project and is not affiliated with Amazfit or Zepp.
