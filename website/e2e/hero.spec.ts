import { expect, test, type Locator, type Page } from '@playwright/test';
import { EXTERNAL, ROUTES } from '../lib/links';

// next/link adds the trailing slash that `trailingSlash: true` exports.
const GUIDE_PATH = `${ROUTES.guide}/`;
const DASHBOARD_LABEL = 'Interactive demo dashboard (sample data)';

/** Headless Chrome's own GPU driver warning: not a page error, so it must not fail a console check. */
const GPU_STALL = /GPU stall due to ReadPixels/;

const dashboard = (page: Page) => page.locator('#product').getByLabel(DASHBOARD_LABEL);

/** True when the element and every ancestor up to `#product` has no visible transform. */
const isFlat = (el: Locator) =>
  el.evaluate((node) => {
    const identity = (t: string) => {
      if (t === 'none') return true;
      const nums = t.slice(t.indexOf('(') + 1, -1).split(',').map(Number);
      const want = nums.length === 6 ? [1, 0, 0, 1, 0, 0] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
      return nums.every((n, i) => Math.abs(n - want[i]) < 1e-6);
    };
    for (let n: Element | null = node; n && n.id !== 'product'; n = n.parentElement) {
      if (!identity(getComputedStyle(n).transform)) return false;
    }
    return true;
  });

/** The replica is server-rendered and hydrated from its own lazy chunk; a click before that is lost. */
const hydrated = (page: Page) =>
  expect.poll(() => dashboard(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber')))).toBe(true);

const scrollTo = (page: Page, y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);

const centreDashboard = (page: Page) =>
  dashboard(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

for (const [width, height] of [
  [1280, 800],
  [1440, 900],
] as const) {
  test.describe(`first view at ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test('headline, calls to action and the top of the dashboard are in the first viewport', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toContainText(/self-hosted.*Amazfit Helio Strap/i);
      await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
      await expect(page.getByRole('link', { name: /Self-host it/ })).toBeInViewport();
      await expect(page.getByRole('link', { name: /View on GitHub/ })).toBeInViewport();
      const box = await dashboard(page).boundingBox();
      expect(box).not.toBeNull();
      // At least 150px of the dashboard sits above the fold, and it is not yet fully visible.
      expect(box!.y).toBeLessThan(height - 150);
      expect(box!.y + box!.height).toBeGreaterThan(height);
      expect(await isFlat(dashboard(page))).toBe(false);
    });

    test('scrolling brings the whole dashboard into view, flat, and scrolling back reverses it', async ({ page }) => {
      await page.goto('/');
      await centreDashboard(page);
      await expect(dashboard(page)).toBeInViewport({ ratio: 1 });
      await expect.poll(() => isFlat(dashboard(page))).toBe(true);
      await scrollTo(page, 0);
      await expect.poll(() => isFlat(dashboard(page))).toBe(false);
    });

    test('the dashboard is interactive before and after the reveal', async ({ page }) => {
      await page.goto('/');
      await hydrated(page);
      const tab = (name: string) => dashboard(page).getByRole('tab', { name });
      // Playwright scrolls a tab into view before clicking it; assert the page
      // starts at the top, then prove the tab works whether or not that scroll
      // happened.
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await tab('Sleep').click();
      await expect(tab('Sleep')).toHaveAttribute('aria-selected', 'true');
      await centreDashboard(page);
      await tab('Activity').click();
      await expect(tab('Activity')).toHaveAttribute('aria-selected', 'true');
    });
  });
}

test.describe('reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

  test('the dashboard is in its final state below the hero text with no transform', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    await hydrated(page);
    const box = await dashboard(page).boundingBox();
    expect(box!.y).toBeLessThan(900 - 150);
    await expect.poll(() => isFlat(dashboard(page))).toBe(true);
    await scrollTo(page, 200);
    expect(await isFlat(dashboard(page))).toBe(true);
    await dashboard(page).getByRole('tab', { name: 'Vitals' }).click();
    await expect(dashboard(page).getByRole('tab', { name: 'Vitals' })).toHaveAttribute('aria-selected', 'true');
  });
});

for (const width of [390, 768, 1280, 1440]) {
  test(`no horizontal overflow at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await centreDashboard(page);
    expect(await overflow()).toBeLessThanOrEqual(0);
  });
}

test('on a phone the dashboard follows the hero without the tilt', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  expect(await isFlat(dashboard(page))).toBe(true);
  const heading = await page.getByRole('heading', { level: 1 }).boundingBox();
  const frame = await dashboard(page).boundingBox();
  expect(frame!.y).toBeGreaterThan(heading!.y + heading!.height);
});

test('calls to action point at the link table', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('#top');
  const github = hero.getByRole('link', { name: /View on GitHub/ });
  await expect(github).toHaveAttribute('href', EXTERNAL.webSource);
  await expect(github).toHaveAttribute('target', '_blank');
  await expect(github).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(hero.getByRole('link', { name: /Self-host it/ })).toHaveAttribute('href', GUIDE_PATH);
});

test('the hero text and a dashboard frame are in the exported HTML', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('Self-hosted health analytics for the Amazfit Helio Strap');
  expect(html).toContain('Self-host it');
  expect(html).toContain('View on GitHub');
  expect(html).toMatch(/aria-label="(Interactive demo dashboard|Dashboard preview) \(sample data\)"/);
});

test('if the dashboard bundle fails to load the hero and a dashboard frame stay visible', async ({ page }) => {
  const CHUNKS = '**/_next/static/chunks/**/*.js';
  await page.route(CHUNKS, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (body.includes('dashboard-replica') || body.includes(DASHBOARD_LABEL)) return route.abort();
    return route.fulfill({ response, body });
  });
  try {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /Self-host it/ })).toBeVisible();
    const frame = page.locator('#product').getByLabel(/\(sample data\)$/);
    await expect(frame).toBeVisible();
    await expect(frame).toContainText('Overview');
  } finally {
    // A chunk request can still be in flight when the last assertion passes; settle it
    // before the page closes so the route handler never throws during teardown.
    await page.unrouteAll({ behavior: 'wait' });
  }
});

test('scrolling the whole page logs no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && !GPU_STALL.test(message.text())) errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= total; y += 450) {
    await scrollTo(page, y);
    await page.waitForTimeout(60);
  }
  await scrollTo(page, 0);
  expect(errors).toEqual([]);
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`a ${reducedMotion} load of the home page logs no console errors or hydration warnings`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() !== 'error' && message.type() !== 'warning') return;
      if (GPU_STALL.test(message.text())) return;
      problems.push(message.text());
    });
    page.on('pageerror', (error) => problems.push(error.message));
    await page.emulateMedia({ reducedMotion });
    await page.goto('/');
    await hydrated(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // Let the entrance animations settle, then check the final state is reached.
    await page.waitForTimeout(1500);
    for (const reveal of await page.locator('.hero-reveal').all()) await expect(reveal).toHaveCSS('opacity', '1');
    expect(problems.filter((text) => /hydrat|did not match|error/i.test(text))).toEqual([]);
    expect(problems).toEqual([]);
  });
}
