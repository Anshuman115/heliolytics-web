import { expect, test } from '@playwright/test';
import { EXTERNAL, FOOTER_LINKS, GUIDE_STEPS, HOME_SECTIONS, NAV_CTA, NAV_DASHBOARD, NAV_LINKS } from '../lib/links';

// next/link adds the trailing slash that `trailingSlash: true` exports.
const internal = (href: string) => href.replace(/^(\/[^/#]+)(#|$)/, '$1/$2');

// `HTMLAnchorElement.href` adds the slash to a bare origin.
const externalUrls = new Set(Object.values(EXTERNAL).map((url) => new URL(url).href));

test('external hrefs equal the verified link table and open safely', async ({ page }) => {
  await page.goto('/');
  const external = page.locator('a[href^="http"]');
  const hrefs = await external.evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).href));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(externalUrls.has(href)).toBe(true);
  for (const a of await external.all()) {
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(a).toContainText('(opens in new tab)');
  }
  const header = page.locator('header');
  await expect(header.getByRole('link', { name: NAV_CTA.label })).toHaveAttribute('href', internal(NAV_CTA.href));
  await expect(page.locator('footer a[href^="http"]')).toHaveCount(FOOTER_LINKS.length);
});

test('navigation links and section anchors', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  for (const link of NAV_LINKS) {
    await expect(nav.getByRole('link', { name: new RegExp(link.label) })).toHaveAttribute('href', link.external ? link.href : internal(link.href));
  }
  const ids = await page.locator('main section[id]').evaluateAll((els) => els.map((el) => el.id));
  expect(ids).toEqual([...HOME_SECTIONS]);
  await nav.getByRole('link', { name: 'Features' }).click();
  await expect(page).toHaveURL(/#features$/);
  await expect(page.locator('#features')).toBeInViewport();
});

for (const width of [390, 1440]) {
  test(`no horizontal overflow at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/self-hosting/']) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });
}

test('nav and footer show the brand mark', async ({ page }) => {
  await page.goto('/');
  const logo = page.locator('header').getByRole('link', { name: 'Heliolytics' });
  await expect(logo).toHaveAttribute('href', '/');
  await expect(logo.locator('img')).toHaveAttribute('alt', 'Heliolytics');
  await expect(page.locator('footer').getByRole('link', { name: 'Heliolytics' }).locator('img')).toBeVisible();

  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('dialog').locator('img[src*="/media/symbol."]')).toBeVisible();
});

test('favicons, manifest and the social card are served by the export', async ({ page, request }) => {
  await page.goto('/');
  for (const path of ['/favicon.ico', '/icon.svg', '/apple-icon.png', '/manifest.webmanifest']) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.name).toBe('Heliolytics');
  expect(manifest.icons.length).toBeGreaterThan(0);
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status(), icon.src).toBe(200);

  const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(ogImage).toBeTruthy();
  const ogPath = new URL(ogImage as string).pathname;
  expect(ogPath.endsWith('.png')).toBe(true);
  const ogResponse = await request.get(ogPath);
  expect(ogResponse.status()).toBe(200);
  expect(ogResponse.headers()['content-type']).toContain('image/png');
});

test('the pages load no external requests', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') external.push(request.url());
  });
  for (const path of ['/', '/self-hosting/']) await page.goto(path);
  expect(external).toEqual([]);
});

test('every image on the pages loads', async ({ page }) => {
  for (const path of ['/', '/self-hosting/', '/no-such-page/']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const images = page.locator('img');
    // Next Image loads below-the-fold images lazily; bring each one into view and
    // wait for its decode so the assertion covers every image, lazy ones included.
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((img: HTMLImageElement) => img.decode().catch(() => undefined));
    }
    const broken = await images.evaluateAll((elements) =>
      elements.filter((image) => (image as HTMLImageElement).naturalWidth === 0).map((image) => image.getAttribute('src') ?? ''),
    );
    expect(broken, path).toEqual([]);
  }
});

test('unknown path shows the branded not-found page with a link home', async ({ page }) => {
  const response = await page.goto('/no-such-page/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to the homepage' })).toHaveAttribute('href', '/');
});

test('mobile menu opens in a sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Self-hosting' })).toHaveAttribute('href', internal('/self-hosting'));
  await expect(dialog.getByRole('link', { name: NAV_CTA.label })).toHaveAttribute('href', internal(NAV_CTA.href));
});

for (const width of [375, 768, 1024, 1440]) {
  test(`header offers the dashboard without wrapping at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const header = page.getByRole('banner');
    const dashboard = header.getByRole('link', { name: NAV_DASHBOARD.label });
    const download = header.getByRole('link', { name: NAV_CTA.label });
    if (width < 768) {
      await expect(dashboard).toBeHidden();
      return;
    }
    await expect(dashboard).toHaveAttribute('href', NAV_DASHBOARD.href);
    const [left, right] = [(await dashboard.boundingBox())!, (await download.boundingBox())!];
    expect(left.y).toBe(right.y);
    expect(left.x + left.width).toBeLessThanOrEqual(right.x);
    expect(await header.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('the phone menu offers the dashboard under the download button', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const dialog = page.getByRole('dialog');
  const dashboard = dialog.getByRole('link', { name: NAV_DASHBOARD.label });
  await expect(dashboard).toHaveAttribute('href', NAV_DASHBOARD.href);
  const download = (await dialog.getByRole('link', { name: NAV_CTA.label }).boundingBox())!;
  expect((await dashboard.boundingBox())!.y).toBeGreaterThanOrEqual(download.y + download.height);
});

test('guide has every step anchor', async ({ page }) => {
  await page.goto('/self-hosting/');
  for (const { id } of GUIDE_STEPS) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
});
