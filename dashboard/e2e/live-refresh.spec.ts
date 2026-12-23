import type { Page } from '@playwright/test';
import { day } from './fake-data';
import { refusal, test, type FakeServer } from './fake-server';
import { expect, expectVisibleFocus } from './fixtures';
import {
  COVERAGE,
  DAILY,
  dot,
  ENDPOINTS,
  group,
  NEWEST,
  next,
  noBrokenValues,
  NOW,
  open,
  previous,
  region,
  REQUEST_ERRORS,
  scored,
  SECOND,
  seed,
  sidewaysScroll,
  tab,
} from './live-page';

const HR = '/api/metrics/hr';
const TEMPERATURE = '/api/metrics/temperature';
const UNREACHABLE = 'Your server cannot be reached. You are still signed in, and this data is from 11:30.';
const PARTLY = 'Some data could not be refreshed. This data is from 11:30.';
const wait = (time: string) => `Your server asks to wait. Try again in ${time}.`;
const TODAY = '?from=2026-12-22&to=2026-12-22';
/** Every read of the newest window, as one refresh makes them. */
const ON_SCREEN = [COVERAGE, ...ENDPOINTS.map((path) => path + NEWEST)].sort();

test.use({ contextOptions: { reducedMotion: 'reduce' } });
test.beforeEach(({ server }) => seed(server));

const banner = (page: Page) => page.getByRole('alert').filter({ has: page.getByRole('button', { name: 'Try again' }) });
const status = (page: Page) => page.getByRole('banner').getByRole('status');
const later = (page: Page, seconds: number) => page.clock.setFixedTime(new Date(Date.parse(NOW) + seconds * 1000));
const comeBack = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
const since = (server: FakeServer, from: number) =>
  server.requests
    .slice(from)
    .map((request) => request.path + request.query)
    .sort();

async function refresh(page: Page) {
  await page.getByRole('button', { name: /^Server / }).click();
  await page.getByRole('menuitem', { name: 'Refresh' }).click();
}

async function openLoaded(page: Page, server: FakeServer) {
  await open(page, server);
  await expect(region(page, 'Readiness')).toContainText('Train');
}

test('Refresh reads everything on screen once and keeps day, tab and range', async ({ page, server }) => {
  await openLoaded(page, server);
  await tab(page, 'Vitals').click();
  await dot(page, '19 Dec, readiness calibrating').click();
  await page.getByRole('radio', { name: 'Last 7 days' }).click();
  await expect(page.getByText('No heart-rate samples on Sat 19 Dec.')).toBeVisible();
  await expect(page.getByText('No overnight skin-temperature samples on Sat 19 Dec.')).toBeVisible();

  const release = server.hold(COVERAGE);
  const before = server.requests.length;
  await refresh(page);
  await expect(status(page)).toContainText('Refreshing');
  await expect(status(page).locator('.bg-ac').filter({ visible: true })).toHaveCount(1);
  await refresh(page);
  release();
  await expect(status(page)).not.toContainText('Refreshing');

  expect(since(server, before)).toEqual(
    [...ON_SCREEN, `${HR}?from=2026-12-19&to=2026-12-19`, `${TEMPERATURE}?from=2026-12-18&to=2026-12-19`].sort(),
  );
  await expect(tab(page, 'Vitals')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('radio', { name: 'Last 7 days' })).toBeChecked();
  await expect(dot(page, '19 Dec, readiness calibrating')).toHaveAttribute('aria-current', 'date');
});

test('a return reads again only after five minutes', async ({ page, server }) => {
  await openLoaded(page, server);
  const before = server.requests.length;
  await later(page, 4 * 60);
  await comeBack(page);
  // Time for a request that should not be there.
  await page.waitForTimeout(300);
  expect(since(server, before)).toEqual([]);

  server.days = server.days.map((row) => (row.dayKey === '2026-12-22' ? { ...row, steps: 9999 } : row));
  await later(page, 6 * 60);
  await comeBack(page);
  await expect(page.getByText('from 0 to 9999 steps')).toBeAttached();
  expect(since(server, before)).toEqual(ON_SCREEN);
});

test('the newest period and the Vitals samples are read again when shown after five minutes', async ({ page, server }) => {
  await openLoaded(page, server);
  await tab(page, 'Vitals').click();
  await expect.poll(() => server.sent(HR).length).toBe(1);
  await tab(page, 'Overview').click();
  await previous(page).click();
  await expect(dot(page, '10 Nov, readiness 40, fair')).toBeVisible();

  const before = server.requests.length;
  await later(page, 10 * 60);
  await next(page).click();
  await dot(page, '22 Dec, readiness 72, good').click();
  await tab(page, 'Vitals').click();
  await expect
    .poll(() => since(server, before))
    .toEqual([...ENDPOINTS.map((path) => path + NEWEST), HR + TODAY, `${TEMPERATURE}?from=2026-12-21&to=2026-12-22`].sort());
});

test('a loaded older period is read again only after Refresh', async ({ page, server }) => {
  await openLoaded(page, server);
  await previous(page).click();
  await expect(dot(page, '10 Nov, readiness 40, fair')).toBeVisible();

  const before = server.requests.length;
  await later(page, 4 * 60);
  await next(page).click();
  await later(page, 10 * 60);
  await previous(page).click();
  await expect(dot(page, '10 Nov, readiness 40, fair')).toBeVisible();
  await later(page, 4 * 60);
  await next(page).click();
  await expect(dot(page, '22 Dec, readiness 72, good')).toBeVisible();
  expect(since(server, before)).toEqual([]);

  await refresh(page);
  await expect.poll(() => since(server, before)).toEqual(ON_SCREEN);
  const refreshed = server.requests.length;
  await previous(page).click();
  await expect.poll(() => since(server, refreshed)).toEqual(ENDPOINTS.map((path) => path + SECOND).sort());
});

test('a day that arrives on Refresh appears, and the selected day stays', async ({ page, server }) => {
  await openLoaded(page, server);
  await dot(page, '19 Dec, readiness calibrating').click();
  server.coverage.dataThrough = '2026-12-23T05:00:00Z';
  server.days.push(day('2026-12-23', scored(90, 'good', 'Push', 42)));
  await refresh(page);
  await expect(status(page)).toContainText('Data through 23 Dec');

  await expect(dot(page, '19 Dec, readiness calibrating')).toHaveAttribute('aria-current', 'date');
  await next(page).click();
  await expect(dot(page, '23 Dec, readiness 90, good')).toHaveAttribute('aria-current', 'date');
});

test('when the read for a new day fails, the banner repeats it', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await openLoaded(page, server);
  const grown = `${DAILY}?from=2026-11-23&to=2026-12-23`;
  server.coverage.dataThrough = '2026-12-23T05:00:00Z';
  server.days.push(day('2026-12-23', scored(90, 'good', 'Push', 42)));
  server.answer(grown, refusal(500, 'internal'));
  await refresh(page);
  await expect(banner(page)).toContainText(PARTLY);

  server.answer(grown);
  const before = server.requests.length;
  await banner(page).getByRole('button', { name: 'Try again' }).click();
  await expect(banner(page)).toHaveCount(0);
  expect(since(server, before)).toEqual([grown]);
  await next(page).click();
  await expect(dot(page, '23 Dec, readiness 90, good')).toBeVisible();
});

test('one failed read touches only its card, and its retry repeats only that read', async ({
  page,
  server,
  expectedErrors,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  server.answer(HR, refusal(503, 'server_busy'));
  await openLoaded(page, server);
  await tab(page, 'Vitals').click();
  await expect(page.getByText('This part could not be loaded.')).toHaveCount(1);
  await expect(group(page, 'HRV: 52 ms')).toBeVisible();
  await expect(page.getByText('No overnight skin-temperature samples on Tue 22 Dec.')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  expect(server.sent(HR)).toHaveLength(1);

  server.answer(HR);
  const before = server.requests.length;
  await region(page, 'Vitals').getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('No heart-rate samples on Tue 22 Dec.')).toBeVisible();
  expect(since(server, before)).toEqual([HR + TODAY]);
});

test('a server that goes away leaves the data and the sign-in, and a retry recovers', async ({
  page,
  server,
  expectedErrors,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await openLoaded(page, server);
  server.takeDown();
  await later(page, 6 * 60);
  await comeBack(page);
  await expect(banner(page)).toContainText(UNREACHABLE);
  await expect(region(page, 'Readiness')).toContainText('Train');
  await expect(page.getByText('could not be loaded')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('heliolytics.server'))).toContain('token-1');
  await noBrokenValues(page);

  server.bringUp();
  const button = banner(page).getByRole('button', { name: 'Try again' });
  for (let press = 0; press < 12 && !(await button.evaluate((node) => node === document.activeElement)); press++) {
    await page.keyboard.press('Tab');
  }
  await expectVisibleFocus(button);
  const before = server.requests.length;
  await page.keyboard.press('Enter');
  await expect(banner(page)).toHaveCount(0);
  expect(since(server, before)).toEqual(ON_SCREEN);
});

test('cards with no data while the server is away come with a banner that dates nothing', async ({
  page,
  server,
  expectedErrors,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await openLoaded(page, server);
  server.takeDown();
  await tab(page, 'Vitals').click();
  await expect(banner(page)).toContainText('Your server cannot be reached. You are still signed in.');
  await expect(banner(page)).not.toContainText('this data is from');
  await expect(page.getByText('This part could not be loaded.')).toHaveCount(2);
});

test('with the server down at the start, the whole page says so', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  server.takeDown();
  await open(page, server).catch(() => {});
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Your server cannot be reached. You are still signed in.',
  );
  server.bringUp();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(region(page, 'Readiness')).toContainText('Train');
});

test('a limited server gets no request until its wait is over', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await openLoaded(page, server);
  server.answer(DAILY, refusal(429, 'rate_limited', { 'Retry-After': '45' }));
  await refresh(page);
  await expect(banner(page)).toContainText(wait('45 seconds'));
  await expect(status(page)).not.toContainText('Refreshing');
  await expect(region(page, 'Readiness')).toContainText('Train');

  server.answer(DAILY);
  const before = server.requests.length;
  await later(page, 20);
  await banner(page).getByRole('button', { name: 'Try again' }).click();
  await expect(banner(page)).toContainText(wait('25 seconds'));
  await refresh(page);
  await previous(page).click();
  await tab(page, 'Vitals').click();
  await expect(page.getByText('This part could not be loaded.').first()).toBeVisible();
  expect(since(server, before)).toEqual([]);

  await later(page, 46);
  await banner(page).getByRole('button', { name: 'Try again' }).click();
  await expect(banner(page)).toHaveCount(0);
  await expect(dot(page, '10 Nov, readiness 40, fair')).toBeVisible();
});

test('a limit without a wait holds for 30 seconds and never holds back signing out', async ({
  page,
  server,
  expectedErrors,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  server.answer(COVERAGE, refusal(429, 'rate_limited'));
  await open(page, server).catch(() => {});
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(wait('30 seconds'));
  await page.getByRole('button', { name: /^Server / }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect.poll(() => server.sent('/api/auth/logout')).toHaveLength(1);
});

test('a busy server is an ordinary failure', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await openLoaded(page, server);
  server.answer(DAILY, refusal(503, 'server_busy'));
  await refresh(page);
  await expect(banner(page)).toContainText(PARTLY);
  expect(server.sent(DAILY)).toHaveLength(2);
});

test('at 375 px the banner and the menu fit', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await page.setViewportSize({ width: 375, height: 800 });
  await openLoaded(page, server);
  server.takeDown();
  await refresh(page);
  await expect(banner(page)).toContainText(UNREACHABLE);
  for (const name of ['Overview', 'Vitals']) {
    await tab(page, name).click();
    await expect(tab(page, name)).toHaveAttribute('aria-selected', 'true');
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  }
});

test('a new day is loading or failed until the newest period is read again', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await openLoaded(page, server);
  const grown = '/api/sleep?from=2026-11-23&to=2026-12-23';
  server.coverage.dataThrough = '2026-12-23T05:00:00Z';
  server.days.push(day('2026-12-23', scored(90, 'good', 'Push', 42)));
  server.answer(grown, refusal(500, 'internal'));
  await refresh(page);
  await expect(banner(page)).toContainText(PARTLY);
  await next(page).click();
  await tab(page, 'Sleep').click();
  const card = region(page, 'Sleep').getByText('This part could not be loaded.').first();
  await expect(card).toBeVisible();
  await expect(page.getByText('No sleep recorded')).toHaveCount(0);

  // A day the old answer covers is shown as before.
  await dot(page, '22 Dec, readiness 72, good').click();
  await expect(region(page, 'Main session')).toContainText('23:00 – 06:30');
  await dot(page, '23 Dec, readiness 90, good').click();

  server.answer(grown);
  const before = server.requests.length;
  await region(page, 'Sleep').getByRole('button', { name: 'Try again' }).first().click();
  await expect(region(page, 'Night unavailable')).toBeVisible();
  expect(since(server, before)).toEqual([grown]);
});

test('the daily read waits for the sleep it speaks of', async ({ page, server }) => {
  const release = server.hold('/api/sleep');
  await open(page, server);
  await expect(region(page, 'Readiness')).toContainText('Train');
  await expect(region(page, 'Daily read')).toHaveCount(0);
  release();
  await expect(region(page, 'Daily read')).toContainText('7 h 12 min asleep.');
});

test('the skin temperature card waits for the daily values it states', async ({ page, server }) => {
  const release = server.hold(DAILY);
  await open(page, server);
  const answered = page.waitForResponse((response) => response.url().includes(TEMPERATURE));
  await tab(page, 'Vitals').click();
  await answered;
  await expect(region(page, 'Vitals')).toContainText('No heart-rate samples');
  await expect(region(page, 'Vitals')).not.toContainText('skin-temperature samples');
  release();
  await expect(region(page, 'Vitals')).toContainText('No overnight skin-temperature samples');
});

test('on a phone the account menu tells when the server last received data', async ({ page, server }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openLoaded(page, server);
  await page.getByRole('button', { name: /^Server / }).click();
  await expect(page.getByRole('menu')).toContainText('Last ingest 22 Dec, 01:30 IST');
  await page.keyboard.press('Escape');

  server.coverage.lastIngestAt = null;
  await refresh(page);
  await page.getByRole('button', { name: /^Server / }).click();
  await expect(page.getByRole('menu')).toContainText('Last ingest unknown');
});
