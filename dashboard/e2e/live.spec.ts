import { day } from './fake-data';
import { refusal, test } from './fake-server';
import { expect } from './fixtures';
import {
  comeBack,
  COVERAGE,
  DAILY,
  dot,
  ENDPOINTS,
  group,
  NEWEST,
  next,
  noBrokenValues,
  open,
  picker,
  previous,
  reads,
  region,
  REQUEST_ERRORS,
  scored,
  SECOND,
  seed,
  sidewaysScroll,
  tab,
} from './live-page';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(({ server }) => seed(server));

test('the latest day shows what the server sent, and averages skip missing values', async ({ page, server }) => {
  await open(page, server);
  await expect(page.getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
  await expect(dot(page, '22 Dec, readiness 78, good')).toHaveAttribute('aria-current', 'date');

  const hero = region(page, 'Readiness');
  await expect(hero.getByRole('group', { name: 'Readiness score: 78 of 100, Good' })).toBeVisible();
  await expect(hero).toContainText('Train');
  await expect(hero).toContainText('28 nights scored');
  await expect(hero).toContainText('Low resting HR score');
  await expect(hero).not.toContainText('Low HRV score');

  const contributors = region(page, 'Contributors');
  await expect(contributors.getByRole('listitem')).toHaveText([
    /^HRV\s*84\/100$/, /^Skin temperature\s*99\/100$/, /^Resting HR\s*52\/100$/, /^Breathing\s*100\/100$/,
  ]);
  await expect(contributors.getByRole('progressbar', { name: 'Resting HR: 52 of 100' })).toBeVisible();
  await expect(contributors).toContainText('Measured: Sleep HRV 54 ms · RHR 65 bpm');

  const rows = region(page, 'Against your normal').getByRole('listitem');
  await expect(rows).toHaveCount(7);
  for (const [index, parts] of [
    ['HRV', '52 ms', 'Better than usual'],
    ['HRV balance', '50 ms', 'Your normal'],
    ['Resting HR', '54 bpm', 'A little off'],
    ["Last night's sleep", '80 of 100'],
    ['Skin temperature', '34.2 °C', 'Off your normal'],
    ['Breathing rate', '14.6 br/min', 'Your normal'],
    ["Yesterday's training load", '61 TRIMP'],
  ].entries()) {
    for (const part of parts) await expect(rows.nth(index)).toContainText(part);
  }
  for (const index of [3, 6]) await expect(rows.nth(index)).not.toContainText(/usual|normal|off/i);

  await expect(region(page, 'Daily read')).toContainText(
    'HRV 52 ms, 4 above your usual. Resting heart rate 54 bpm, 2 above your usual. 7 h 12 min asleep.',
  );
  for (const name of [
    'Avg steps: 3000 / day',
    'Avg readiness: 70 of 100',
    'Avg sleep: 6 h 36 min',
    'Avg stress: 36 of 100',
    'PAI: 55 pts',
    'Training load: 88 TRIMP',
    'Workout calories: 310 kcal',
  ]) {
    await expect(group(page, name)).toBeVisible();
  }
  await expect(page.getByText('from 62 to 78 points, 28 days without a value')).toBeAttached();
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
  await expect(stages).toHaveText([/Awake\s*18m/, /REM\s*1h 42m/, /Light\s*4h 0m/, /Deep\s*1h 30m/]);
  await expect(region(page, 'Naps')).toContainText('1 nap · 35m asleep');
  await expect(region(page, 'Naps')).toContainText('13:00 – 13:40');
  await expect(region(page, 'Day total')).toContainText('7h 47m');

  await dot(page, '17 Dec, readiness 62, fair').click();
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

test('vitals show the daily values, and say when there are no samples', async ({ page, server }) => {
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

  await dot(page, '21 Dec, no score').click();
  await expect(hero).toContainText('No score');
  await expect(group(page, 'Training load: 0 TRIMP')).toBeVisible();
  await expect(group(page, 'PAI: n/a')).toBeVisible();
  await expect(group(page, 'Workout calories: n/a')).toBeVisible();
  await expect(region(page, 'Contributors')).toContainText('No score for this day');

  await dot(page, '20 Dec, no score').click();
  await expect(group(page, 'Training load: n/a')).toBeVisible();
  await tab(page, 'Vitals').click();
  await expect(group(page, 'SpO2: n/a')).toBeVisible();
  await tab(page, 'Overview').click();

  await dot(page, '19 Dec, no score').click();
  await expect(hero).toContainText('No strap score is available for this night.');
  await expect(region(page, 'Against your normal')).toContainText('47 ms');

  await dot(page, '18 Dec, no score').click();
  await expect(hero).toContainText('No score');
  await expect(region(page, 'Against your normal')).toHaveCount(0);
  await noBrokenValues(page);
});

test.describe('in another time zone', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });

  test('days and times stay IST', async ({ page, server }) => {
    await open(page, server);
    await expect(dot(page, '22 Dec, readiness 78, good')).toHaveAttribute('aria-current', 'date');
    await expect(page.getByRole('button', { name: 'Select Dec 22, readiness 78, good' })).toBeVisible();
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
  await expect(dot(page, '10 Nov, readiness 40, low')).toBeVisible();
  for (const path of ENDPOINTS) expect(reads(server, path)).toEqual([NEWEST, SECOND]);

  await next(page).click();
  await expect(dot(page, '22 Dec, readiness 78, good')).toBeVisible();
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
  await expect(dot(page, '10 Nov, readiness 40, low')).toBeVisible();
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
  await expect(dot(page, '10 Nov, readiness 40, low')).toBeVisible();
  expect(server.requests.slice(before).map((request) => request.path + request.query)).toEqual([DAILY + SECOND]);
});

test('stepping back stops at one year', async ({ page, server }) => {
  await open(page, server);
  for (let step = 0; step < 12; step++) await previous(page).click();
  await expect(previous(page)).toBeDisabled();
  await expect(picker(page)).toContainText('Start of history');
  await expect(picker(page)).toContainText('23 Dec to 21 Jan');
  await expect(dot(page, '23 Dec, no score')).toBeVisible();
  for (const path of ENDPOINTS) {
    const from = reads(server, path).map((query) => new URLSearchParams(query).get('from')!);
    expect(from.sort()[0]).toBe('2025-12-23');
    expect(new Set(from).size).toBe(from.length);
  }
});

test('newer data on return joins the newest period and leaves the selection', async ({ page, server }) => {
  await open(page, server);
  await dot(page, '19 Dec, no score').click();
  server.coverage.dataThrough = '2026-12-23T05:00:00Z';
  server.days.push(day('2026-12-23', scored(90, 'good', 'Push', 42)));
  await comeBack(page);

  await expect(dot(page, '23 Dec, readiness 90, good')).toBeHidden();
  await expect(dot(page, '19 Dec, no score')).toHaveAttribute('aria-current', 'date');
  await expect.poll(() => reads(server, DAILY).at(-1)).toBe('?from=2026-11-23&to=2026-12-23');
  await next(page).click();
  await expect(dot(page, '23 Dec, readiness 90, good')).toHaveAttribute('aria-current', 'date');
});

test('a refresh that fails keeps the data on screen and says so', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await open(page, server);
  await expect(region(page, 'Readiness')).toContainText('Train');
  for (const path of [COVERAGE, ...ENDPOINTS]) server.answer(path, refusal(500, 'internal'));
  await comeBack(page);
  await expect.poll(() => [COVERAGE, ...ENDPOINTS].map((path) => server.sent(path).length)).toEqual([2, 2, 2, 2]);

  await expect(region(page, 'Readiness')).toContainText('Train');
  await expect(page.getByRole('alert').filter({ hasText: 'Some data could not be refreshed. This data is from 11:30.' })).toBeVisible();
  await expect(page.getByText('could not be loaded')).toHaveCount(0);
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
