import type { Page } from '@playwright/test';
import { anchorFromDate, buildDemo, DEMO_SEED, type DemoDay } from '@shared/lib/demo';
import { expect, test } from './fixtures';

// Same anchor rule as next.config.mjs, so the expected values come from the dataset the build exported.
const { post } = buildDemo({ seed: DEMO_SEED, anchor: process.env.DEMO_ANCHOR ?? anchorFromDate(new Date()) });
const scored = post.days.filter((day) => day.readiness.status === 'scored');
const latest = scored.at(-1)!;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

const dot = (page: Page, day: DemoDay) =>
  page.getByRole('button', { name: `${short(day.date)}, readiness ${day.readiness.score}, ${day.readiness.band}`, exact: true });
const score = (page: Page, day: DemoDay) =>
  page.getByRole('group', { name: new RegExp(`^Readiness score: ${day.readiness.score} of 100`) });
const average = (page: Page, days: number) => page.getByText(`Average over ${days} days to ${short(latest.date)}`);

async function open(page: Page) {
  await page.goto('/demo/');
  const overview = page.getByRole('tab', { name: 'Overview' });
  // React tags the DOM once it has hydrated; a click before that is lost.
  await expect.poll(() => overview.evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber')))).toBe(true);
}

test('opens on the latest scored day, 30 days and Overview', async ({ page }) => {
  await open(page);
  await expect(page).toHaveTitle('Demo · Heliolytics dashboard');
  await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
  await expect(dot(page, latest)).toHaveAttribute('aria-current', 'date');
  await expect(score(page, latest)).toBeVisible();
  await expect(page.getByText(`Data through ${short(post.coverage.dataThrough)}`).filter({ visible: true })).toBeVisible();
});

for (const [width, connect] of [
  [1440, 'Connect your server'],
  [375, 'Connect'],
] as const) {
  test(`at ${width} px the header stays with the sample data label and the connect button`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);

    const header = page.getByRole('banner');
    expect((await header.boundingBox())!.y).toBe(0);
    await expect(header.getByText('Sample data').filter({ visible: true })).toBeInViewport();
    const link = header.getByRole('link', { name: connect, exact: true });
    await expect(link).toBeInViewport();
    await link.click();
    await expect(page).toHaveURL('/connect/');
  });
}

test('all four tabs show their view', async ({ page }) => {
  await open(page);
  for (const name of ['Sleep', 'Activity', 'Vitals']) {
    await page.getByRole('tab', { name }).click();
    await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Readiness', exact: true })).toHaveCount(0);
  }
  await page.getByRole('tab', { name: 'Overview' }).click();
  await expect(page.getByRole('region', { name: 'Readiness', exact: true })).toBeVisible();
});

test('picking a day changes the values', async ({ page }) => {
  await open(page);
  const other = scored.slice(-25, -1).find((day) => day.readiness.score !== latest.readiness.score)!;
  await dot(page, other).click();
  await expect(score(page, other)).toBeVisible();
  await expect(page.getByRole('group', { name: `Training load: ${other.trimp} TRIMP`, exact: true })).toBeVisible();
});

test('7 and 30 days change the range', async ({ page }) => {
  await open(page);
  await page.getByRole('radio', { name: 'Last 7 days' }).click();
  await expect(average(page, 7)).toBeVisible();
  await page.getByRole('radio', { name: 'Last 30 days' }).click();
  await expect(average(page, 30)).toBeVisible();
});

test('the window steps back to the start of the year and forward again', async ({ page }) => {
  await open(page);
  const previous = page.getByRole('button', { name: 'Previous 30 days' });
  const next = page.getByRole('button', { name: 'Next 30 days' });
  const steps = Math.ceil((post.days.length - 30) / 30);

  for (let step = 0; step < steps; step += 1) await previous.click();
  await expect(previous).toBeDisabled();
  await expect(page.getByText('Start of history')).toBeVisible();
  await expect(page.getByText(`Average over 30 days to ${short(post.days[29]!.date)}`)).toBeVisible();

  for (let step = 0; step < steps; step += 1) await next.click();
  await expect(next).toBeDisabled();
  await expect(average(page, 30)).toBeVisible();
});

test('using the demo makes no request', async ({ page }) => {
  await open(page);
  await page.waitForLoadState('networkidle');
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  for (const name of ['Sleep', 'Activity', 'Vitals', 'Overview']) {
    await page.getByRole('tab', { name }).click();
    await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
  }
  await page.getByRole('radio', { name: 'Last 7 days' }).click();
  await page.getByRole('button', { name: 'Previous 7 days' }).click();
  await expect(page.getByText('Latest day reached')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(requests).toEqual([]);
});

test('reduced motion switches views without movement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');

  await page.getByRole('tab', { name: 'Sleep' }).click();
  const view = page.getByRole('tabpanel').locator(':scope > div > div');
  await expect(view).toHaveCount(1);
  await expect(view).toHaveCSS('opacity', '1');
  await expect(view).toHaveCSS('transform', 'none');
});
