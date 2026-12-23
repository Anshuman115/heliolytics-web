import type { Page } from '@playwright/test';
import { activity, component, day, night, scoring, session, type Fields } from './fake-data';
import { refusal, SERVER, test, type FakeServer } from './fake-server';
import { expect } from './fixtures';

const DAILY = '/api/daily-metrics';
const ENDPOINTS = [DAILY, '/api/sleep', '/api/activities'];
const COVERAGE = '/api/metrics/coverage';
const NEWEST = '?from=2026-11-23&to=2026-12-22';
const SECOND = '?from=2026-10-24&to=2026-11-22';
/** 11:30 IST on 23 December. */
const NOW = '2026-12-23T06:00:00Z';
const REQUEST_ERRORS = [/Failed to load resource/, /blocked by CORS policy/];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const scored = (score: number, band: string, verdict: string, nights: number, components: Fields[] = []) => ({
  readiness: score,
  readinessStatus: 'scored',
  readinessBand: band,
  verdict,
  readinessComponents: scoring('scored', nights, components),
});

const unscored = (status: string, nights: number) => ({ readinessStatus: status, readinessComponents: scoring(status, nights) });

const CONTRIBUTORS = [
  component('hrv', { value: 52, delta: 4, weight: 0.3, points: 24, effect: 'helping' }),
  component('hrv_balance', { value: Math.log(50), weight: 0.15, points: 9, effect: 'normal' }),
  component('sleeping_hr', { value: 54, delta: 2, weight: 0.2, points: 9, effect: 'holdingBackALittle' }),
  component('sleep', { value: 80, weight: 0.15, points: 12 }),
  component('skin_temp', { value: 34.2, weight: 0.1, points: 2, effect: 'holdingBack' }),
  component('resp_rate', { value: 14.6, weight: 0.05, points: 3, effect: 'normal' }),
  component('load', { value: 61, weight: 0.05, points: 2 }),
  component('something_new', { value: 1, weight: 0.5, points: 50, effect: 'helping' }),
];

/** 22 Dec is full, 21 is nearly empty, 20 has no row, 19 calibrates, 18 has no baseline, 17 has only a nap. */
function seed(server: FakeServer) {
  server.days = [
    day('2026-11-10', { steps: 4321, ...scored(40, 'fair', 'Easy', 20) }),
    day('2026-12-17', { steps: 1000, stressAvg: 41, ...scored(50, 'fair', 'Easy', 36) }),
    day('2026-12-18', { ...unscored('no_baseline', 17) }),
    day('2026-12-19', { steps: 3001, ...unscored('calibrating', 9) }),
    day('2026-12-21', { steps: 0, trainingLoad: 0, ...unscored('no_data', 40) }),
    day('2026-12-22', {
      steps: 8000,
      restingHr: 54,
      hrvRmssd: 52,
      respRate: 14.6,
      spo2Avg: 96.8,
      spo2Samples: 42,
      stressAvg: 30,
      skinTempNightC: 34.2,
      skinTempDeviationC: 0.3,
      timeInBedMins: 450,
      sleepEfficiencyPct: 96,
      workoutCalories: 310,
      trainingLoad: 87.6,
      paiScore: 55,
      ...scored(72, 'good', 'Train', 41, CONTRIBUTORS),
    }),
  ];
  server.nights = [
    night('2026-12-17', null, [
      session('2026-12-17T07:30:00Z', '2026-12-17T08:00:00Z', { total: 30, deep: 0, rem: 0, light: 30, wake: 0 }),
    ]),
    night('2026-12-19', session('2026-12-18T18:00:00Z', '2026-12-19T00:00:00Z', { total: 360, deep: 60, rem: 60, light: 240, wake: 0 })),
    night(
      '2026-12-22',
      session('2026-12-21T17:30:00Z', '2026-12-22T01:00:00Z', { total: 432, deep: 90, rem: 102, light: 240, wake: 18 }, [
        ['2026-12-21T17:30:00Z', '2026-12-21T21:30:00Z', 4],
        ['2026-12-21T21:30:00Z', '2026-12-21T23:00:00Z', 5],
        ['2026-12-21T23:00:00Z', '2026-12-21T23:18:00Z', 7],
        ['2026-12-21T23:18:00Z', '2026-12-22T01:00:00Z', 8],
      ]),
      [session('2026-12-22T07:30:00Z', '2026-12-22T08:10:00Z', { total: 35, deep: 0, rem: 0, light: 35, wake: 5 })],
    ),
  ];
  server.activities = [
    activity('2026-12-22', '2026-12-22T02:00:00Z', 1800, 'Workout'),
    activity('2026-12-22', '2026-12-22T12:30:00Z', 2700, 'Outdoor run', {
      calories: 310,
      steps: 4200,
      minHr: 98,
      avgHr: 141,
      maxHr: 172,
    }),
    activity('2026-12-22', '2026-12-22T05:00:00Z', 600, 'walk', { kind: 'auto', steps: 900, calories: 0 }),
  ];
}

const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const group = (page: Page, name: string | RegExp) => page.getByRole('group', { name, exact: true });
const picker = (page: Page) => region(page, 'Pick a day');
const dot = (page: Page, label: string) => picker(page).getByRole('button', { name: label, exact: true });
const previous = (page: Page) => page.getByRole('button', { name: 'Previous 30 days' });
const next = (page: Page) => page.getByRole('button', { name: 'Next 30 days' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name });
const reads = (server: FakeServer, path: string) => server.sent(path).map((request) => request.query);
const sidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function open(page: Page, server: FakeServer) {
  await page.clock.setFixedTime(NOW);
  const saved = JSON.stringify({ url: SERVER, serverId: 'server-1', token: server.issueToken() });
  await page.addInitScript((value) => localStorage.setItem('heliolytics.server', value), saved);
  await page.goto('/dashboard/');
  await expect(tab(page, 'Overview')).toHaveAttribute('aria-selected', 'true');
}

async function noBrokenValues(page: Page) {
  await expect(page.getByRole('main')).not.toContainText(/NaN|\bnull\b|undefined/);
}

/** The return to the page that makes old data be read again. */
async function comeBack(page: Page) {
  await page.clock.setFixedTime(new Date(Date.parse(NOW) + 6 * 60_000));
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
}

test.beforeEach(({ server }) => seed(server));

test('the latest day shows what the server sent, and averages skip missing values', async ({ page, server }) => {
  await open(page, server);
  await expect(page.getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
  await expect(dot(page, '22 Dec, readiness 72, good')).toHaveAttribute('aria-current', 'date');

  const hero = region(page, 'Readiness');
  await expect(hero.getByRole('group', { name: 'Readiness score: 72 of 100, Good' })).toBeVisible();
  await expect(hero).toContainText('Train');
  await expect(hero).toContainText('41 baseline nights');

  const rows = region(page, 'Contributors').getByRole('listitem');
  await expect(rows).toHaveCount(7);
  for (const [index, parts] of [
    ['HRV', '52 ms', 'Helping', '24 / 30 pts'],
    ['HRV balance', '50 ms', 'Your normal', '9 / 15 pts'],
    ['Resting HR', '54 bpm', 'Holding back', '9 / 20 pts'],
    ["Last night's sleep", '80 of 100', '12 / 15 pts'],
    ['Skin temperature', '34.2 °C', 'Holding back', '2 / 10 pts'],
    ['Breathing rate', '14.6 br/min', 'Your normal', '3 / 5 pts'],
    ["Yesterday's training load", '61 TRIMP', '2 / 5 pts'],
  ].entries()) {
    for (const part of parts) await expect(rows.nth(index)).toContainText(part);
  }
  for (const index of [3, 6]) await expect(rows.nth(index)).not.toContainText(/Helping|Your normal|Holding back/);

  await expect(region(page, 'Daily read')).toContainText(
    'HRV 52 ms, 4 above your usual. Resting heart rate 54 bpm, 2 above your usual. 7 h 12 min asleep.',
  );
  for (const name of [
    'Avg steps: 3000 / day',
    'Avg readiness: 61 of 100',
    'Avg sleep: 6 h 36 min',
    'Avg stress: 36 of 100',
    'PAI: 55 pts',
    'Training load: 88 TRIMP',
    'Workout calories: 310 kcal',
  ]) {
    await expect(group(page, name)).toBeVisible();
  }
  await expect(page.getByText('from 50 to 72 points, 28 days without a value')).toBeAttached();
  await expect(page.getByText('from 0 to 8000 steps, 26 days without a value')).toBeAttached();
  await expect(page.getByRole('banner').getByLabel('Sync status')).toContainText('Data through 22 Dec');
  await noBrokenValues(page);
});

test('sleep keeps the night and the naps apart', async ({ page, server }) => {
  await open(page, server);
  await tab(page, 'Sleep').click();
  const main = region(page, 'Main session');
  for (const text of ['23:00 – 06:30', '96% efficient', '7h 30m', '18m']) await expect(main).toContainText(text);
  const stages = main.getByRole('list', { name: 'Stage breakdown' }).getByRole('listitem');
  await expect(stages).toHaveText([/Deep\s*1h 30m/, /REM\s*1h 42m/, /Light\s*4h 0m/, /Awake\s*18m/]);
  await expect(region(page, 'Naps')).toContainText('1 nap · 35m asleep');
  await expect(region(page, 'Naps')).toContainText('13:00 – 13:40');
  await expect(region(page, 'Day total')).toContainText('7h 47m');

  await dot(page, '17 Dec, readiness 50, fair').click();
  await expect(region(page, 'Night unavailable')).toContainText('No sleep recorded for this night.');
  await expect(region(page, 'Naps')).toContainText('1 nap · 30m asleep');
  await expect(region(page, 'Day total')).toHaveCount(0);
  await noBrokenValues(page);
});

test('activity keeps workouts and movement apart and lists a manual workout without measurements', async ({ page, server }) => {
  await open(page, server);
  await tab(page, 'Activity').click();
  const workouts = region(page, 'Recorded workouts').getByRole('listitem');
  await expect(workouts).toHaveCount(2);
  await expect(workouts.first()).toContainText('Workout07:30 – 08:00');
  await expect(workouts.first()).toContainText(/Duration\s*30m\s*Calories\s*n\/a\s*Steps\s*n\/a/);
  await expect(workouts.first()).toContainText('Not recorded');
  await expect(workouts.last()).toContainText('Outdoor run18:00 – 18:45');
  await expect(workouts.last()).toContainText(/45m.*310 kcal.*4,200/);
  await expect(workouts.last()).toContainText(/Min 98.*Avg 141.*Max 172/);

  const movement = region(page, 'Automatic movement').getByRole('listitem');
  await expect(movement).toHaveCount(1);
  await expect(movement).toContainText('Walk10:30 – 10:40');
  await expect(movement).toContainText('0 kcal');
  await expect(page.getByText('from 0 to 75 min a day, 25 days without a record')).toBeAttached();
  await noBrokenValues(page);
});

test('vitals show the daily values, and the day charts have no samples yet', async ({ page, server }) => {
  await open(page, server);
  await tab(page, 'Vitals').click();
  for (const name of [
    'Resting heart rate: 54 bpm',
    'HRV: 52 ms',
    'Respiration: 14.6 br/min',
    'SpO2: 97 %, 42 samples',
    'Stress: 30 of 100',
    'Skin temperature: 34.2 °C, +0.3 °C from normal',
  ]) {
    await expect(group(page, name)).toBeVisible();
  }
  await expect(page.getByText('No heart-rate samples on Tue 22 Dec.')).toBeVisible();
  await expect(page.getByText('No overnight skin-temperature samples on Tue 22 Dec.')).toBeVisible();
  await noBrokenValues(page);
});

test('a zero is zero, a null is missing, a day without a row is a gap, and unscored days say why', async ({ page, server }) => {
  await open(page, server);
  const hero = region(page, 'Readiness');

  await dot(page, '21 Dec, no data').click();
  await expect(hero).toContainText('No data');
  await expect(group(page, 'Training load: 0 TRIMP')).toBeVisible();
  await expect(group(page, 'PAI: n/a')).toBeVisible();
  await expect(group(page, 'Workout calories: n/a')).toBeVisible();
  await expect(region(page, 'Contributors')).toContainText('No score for this day');

  await dot(page, '20 Dec, no data').click();
  await expect(group(page, 'Training load: n/a')).toBeVisible();
  await tab(page, 'Vitals').click();
  await expect(group(page, 'SpO2: n/a')).toBeVisible();
  await tab(page, 'Overview').click();

  await dot(page, '19 Dec, readiness calibrating').click();
  await expect(hero).toContainText('Learning');
  await expect(hero).toContainText('Calibrating · 9 of 14 nights.');

  await dot(page, '18 Dec, no baseline').click();
  await expect(hero).toContainText('No baseline');
  await expect(region(page, 'Daily read')).toContainText('17 baseline nights');
  await noBrokenValues(page);
});

test.describe('in another time zone', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });

  test('days and times stay IST', async ({ page, server }) => {
    await open(page, server);
    await expect(dot(page, '22 Dec, readiness 72, good')).toHaveAttribute('aria-current', 'date');
    await expect(page.getByRole('button', { name: 'Select Dec 22, readiness 72, good' })).toBeVisible();
    await expect(region(page, 'Readiness')).toContainText('Tue 22 Dec');
    await expect(page.getByRole('banner').getByLabel('Sync status')).toContainText('Last ingest 22 Dec, 01:30 IST');
    await tab(page, 'Sleep').click();
    await expect(region(page, 'Main session')).toContainText('23:00 – 06:30');
    expect(reads(server, DAILY)).toEqual([NEWEST]);
  });
});

test('each period is read once, when it is first shown', async ({ page, server }) => {
  await open(page, server);
  await expect(region(page, 'Readiness')).toContainText('Train');
  for (const path of ENDPOINTS) expect(reads(server, path)).toEqual([NEWEST]);

  await previous(page).click();
  await expect(dot(page, '10 Nov, readiness 40, fair')).toBeVisible();
  for (const path of ENDPOINTS) expect(reads(server, path)).toEqual([NEWEST, SECOND]);

  await next(page).click();
  await expect(dot(page, '22 Dec, readiness 72, good')).toBeVisible();
  for (const path of ENDPOINTS) expect(reads(server, path)).toEqual([NEWEST, SECOND]);
});

test('the picker stays usable while a period is slow', async ({ page, server }) => {
  const release = server.hold(DAILY + SECOND);
  await open(page, server);
  await previous(page).click();
  await expect(dot(page, '10 Nov, loading')).toBeVisible();
  await expect(region(page, 'Readiness')).toHaveCount(0);

  await dot(page, '10 Nov, loading').click();
  await expect(dot(page, '10 Nov, loading')).toHaveAttribute('aria-current', 'date');
  await next(page).click();
  await expect(region(page, 'Readiness')).toContainText('Train');
  await previous(page).click();
  release();
  await expect(dot(page, '10 Nov, readiness 40, fair')).toBeVisible();
});

test('after a failed period the picker stays usable, and retry repeats only that read', async ({
  page,
  server,
  expectedErrors,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  server.answer(DAILY + SECOND, refusal(500, 'internal'));
  await open(page, server);
  await previous(page).click();
  await expect(picker(page)).toContainText('These days could not be loaded.');
  await expect(dot(page, '10 Nov, not loaded')).toBeVisible();
  await next(page).click();
  await expect(picker(page)).not.toContainText('could not be loaded');
  await previous(page).click();
  await expect(picker(page)).toContainText('These days could not be loaded.');

  server.answer(DAILY + SECOND);
  const before = server.requests.length;
  await picker(page).getByRole('button', { name: 'Try again' }).click();
  await expect(dot(page, '10 Nov, readiness 40, fair')).toBeVisible();
  expect(server.requests.slice(before).map((request) => request.path + request.query)).toEqual([DAILY + SECOND]);
});

test('stepping back stops at one year', async ({ page, server }) => {
  await open(page, server);
  for (let step = 0; step < 12; step++) await previous(page).click();
  await expect(previous(page)).toBeDisabled();
  await expect(picker(page)).toContainText('Start of history');
  await expect(picker(page)).toContainText('23 Dec to 21 Jan');
  await expect(dot(page, '23 Dec, no data')).toBeVisible();
  for (const path of ENDPOINTS) {
    const from = reads(server, path).map((query) => new URLSearchParams(query).get('from')!);
    expect(from.sort()[0]).toBe('2025-12-23');
    expect(new Set(from).size).toBe(from.length);
  }
});

test('newer data on return joins the newest period and leaves the selection', async ({ page, server }) => {
  await open(page, server);
  await dot(page, '19 Dec, readiness calibrating').click();
  server.coverage.dataThrough = '2026-12-23T05:00:00Z';
  server.days.push(day('2026-12-23', scored(90, 'good', 'Push', 42)));
  await comeBack(page);

  await expect(dot(page, '23 Dec, readiness 90, good')).toBeHidden();
  await expect(dot(page, '19 Dec, readiness calibrating')).toHaveAttribute('aria-current', 'date');
  await expect.poll(() => reads(server, DAILY).at(-1)).toBe('?from=2026-11-23&to=2026-12-23');
  await next(page).click();
  await expect(dot(page, '23 Dec, readiness 90, good')).toHaveAttribute('aria-current', 'date');
});

test('a refresh that fails keeps the data on screen', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await open(page, server);
  await expect(region(page, 'Readiness')).toContainText('Train');
  for (const path of [COVERAGE, ...ENDPOINTS]) server.answer(path, refusal(500, 'internal'));
  await comeBack(page);
  await expect.poll(() => [COVERAGE, ...ENDPOINTS].map((path) => server.sent(path).length)).toEqual([2, 2, 2, 2]);

  await expect(region(page, 'Readiness')).toContainText('Train');
  await expect(page.getByText('could not')).toHaveCount(0);
  await expect(page.getByRole('banner').getByLabel('Sync status')).toContainText('Data through 22 Dec');
});

test('at 375 px every tab fits', async ({ page, server }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await open(page, server);
  for (const name of ['Overview', 'Sleep', 'Activity', 'Vitals']) {
    await tab(page, name).click();
    await expect(tab(page, name)).toHaveAttribute('aria-selected', 'true');
    await expect(picker(page).or(region(page, 'Vitals')).first()).toBeVisible();
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  }
});
