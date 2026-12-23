import type { Page } from '@playwright/test';
import { day, series } from './fake-data';
import { test, type FakeServer } from './fake-server';
import { expect } from './fixtures';
import { dot, group, noBrokenValues, open, region, seed, tab } from './live-page';

const HR = '/api/metrics/hr';
const TEMPERATURE = '/api/metrics/temperature';
const OF_22 = '?from=2026-12-22&to=2026-12-22';
const OF_19 = '?from=2026-12-19&to=2026-12-19';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** The samples of one IST calendar day. */
const sampled = (date: string, samples: [clock: string, value: number][]) =>
  series(
    date,
    samples.map(([clock, value]) => [`${date}T${clock}:00+05:30`, value]),
  );

test.beforeEach(({ server }) => {
  seed(server);
  server.heartRate = [
    sampled('2026-12-19', [
      ['10:00', 70],
      ['10:05', 75],
    ]),
    sampled('2026-12-22', [
      ['02:00', 50],
      ['02:05', 52],
      ['02:35', 51],
      ['03:10', 60],
      ['03:15', 64],
    ]),
  ];
  // The night of the 22nd runs from 23:00 to 06:30, and its nap from 13:00.
  server.temperature = [
    sampled('2026-12-17', [['13:10', 35]]),
    sampled('2026-12-21', [
      ['22:30', 30],
      ['23:00', 33.5],
      ['23:30', 33.8],
    ]),
    sampled('2026-12-22', [
      ['01:00', 34.1],
      ['06:30', 38],
      ['13:10', 36],
    ]),
  ];
});

const chart = (page: Page, name: string) => page.getByRole('group', { name: `${name} chart` });
const sent = (server: FakeServer) => [HR, TEMPERATURE].flatMap((path) => server.sent(path).map((request) => path + request.query));
const heartRange = (page: Page, date: string, range: string) => page.getByText(`Heart rate on ${date}: from ${range} bpm.`);

async function openVitals(page: Page, server: FakeServer) {
  await open(page, server);
  await tab(page, 'Vitals').click();
}

test('samples are asked for only on the Vitals tab, for the selected day', async ({ page, server }) => {
  await open(page, server);
  await dot(page, '19 Dec, readiness calibrating').click();
  await tab(page, 'Sleep').click();
  await dot(page, '22 Dec, readiness 72, good').click();
  expect(sent(server)).toEqual([]);

  await tab(page, 'Vitals').click();
  await expect(heartRange(page, 'Tue 22 Dec', '50 to 64')).toBeAttached();
  await expect.poll(() => sent(server)).toEqual([HR + OF_22, `${TEMPERATURE}?from=2026-12-21&to=2026-12-22`]);
});

test('heart rate is drawn at its real times, broken where the strap was off', async ({ page, server }) => {
  await openVitals(page, server);
  const heart = chart(page, 'Heart rate');
  // One stroke up to 02:35, thirty minutes after the sample before it, and one after the 35 minute gap.
  await expect.poll(async () => (await heart.locator('.recharts-area-curve').getAttribute('d'))?.match(/M/g)?.length).toBe(2);

  await heart.locator('svg.recharts-surface').first().focus();
  await expect(heart).toContainText(/02:00.*50 bpm/);
  await page.keyboard.press('ArrowRight');
  await expect(heart).toContainText(/02:05.*52 bpm/);
  await page.keyboard.press('ArrowRight');
  await expect(heart).toContainText(/02:35.*51 bpm/);
});

test('skin temperature counts only the samples of the main sleep', async ({ page, server }) => {
  await openVitals(page, server);
  await expect(
    page.getByText('Skin temperature on Tue 22 Dec: 3 overnight samples from 33.5 to 34.1 °C, +0.3 °C from normal.'),
  ).toBeAttached();

  await dot(page, '17 Dec, readiness 50, fair').click();
  await expect(page.getByText('No overnight skin-temperature samples on Thu 17 Dec.')).toBeVisible();
  await noBrokenValues(page);
});

test('too few SpO2 samples stay unscored, and a missing deviation is not invented', async ({ page, server }) => {
  server.days = [
    ...server.days.filter((row) => row.dayKey !== '2026-12-22'),
    day('2026-12-22', { spo2Samples: 2, skinTempNightC: 34.2 }),
  ];
  await openVitals(page, server);

  await expect(group(page, 'SpO2: n/a, 2 samples')).toContainText('2 samples, too few to score');
  await expect(group(page, 'Skin temperature: 34.2 °C, No normal recorded')).toBeVisible();
  await expect(
    page.getByText('3 overnight samples from 33.5 to 34.1 °C, no usual reading to compare.'),
  ).toBeAttached();
  await expect(region(page, 'Vitals')).not.toContainText('from normal');
  await noBrokenValues(page);
});

test('a day left before it loads is cancelled and never shows under another date', async ({ page, server }) => {
  const cancelled: string[] = [];
  page.on('requestfailed', (request) => cancelled.push(new URL(request.url()).search));
  await openVitals(page, server);
  await expect(heartRange(page, 'Tue 22 Dec', '50 to 64')).toBeAttached();

  const release = server.hold(HR + OF_19);
  await dot(page, '19 Dec, readiness calibrating').click();
  await expect(region(page, 'Vitals')).toContainText('Sat 19 Dec');
  await expect(chart(page, 'Heart rate')).toHaveCount(0);

  await dot(page, '18 Dec, no baseline').click();
  await expect.poll(() => cancelled).toContain(OF_19);
  release();
  await expect(page.getByText('No heart-rate samples on Fri 18 Dec.')).toBeVisible();
  await expect(chart(page, 'Heart rate')).toHaveCount(0);

  await dot(page, '19 Dec, readiness calibrating').click();
  await expect(heartRange(page, 'Sat 19 Dec', '70 to 75')).toBeAttached();

  // A loaded day shows at once, without being asked for again.
  const before = server.requests.length;
  await dot(page, '22 Dec, readiness 72, good').click();
  await expect(heartRange(page, 'Tue 22 Dec', '50 to 64')).toBeAttached();
  expect(server.requests).toHaveLength(before);
});
