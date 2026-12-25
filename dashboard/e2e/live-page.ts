/** The signed-in dashboard over a seeded fake server, and the parts of it the tests look at. */
import type { Page } from '@playwright/test';
import { activity, component, day, night, scoring, session, strapRead, type Fields } from './fake-data';
import { SERVER, type FakeServer } from './fake-server';
import { expect } from './fixtures';

export const DAILY = '/api/daily-metrics';
export const ENDPOINTS = [DAILY, '/api/sleep', '/api/activities'];
export const COVERAGE = '/api/metrics/coverage';
export const NEWEST = '?from=2026-11-23&to=2026-12-22';
export const SECOND = '?from=2026-10-24&to=2026-11-22';
/** 11:30 IST on 23 December. */
export const NOW = '2026-12-23T06:00:00Z';
export const REQUEST_ERRORS = [/Failed to load resource/, /blocked by CORS policy/];

export const scored = (score: number, band: string, verdict: string, nights: number, components: Fields[] = []) => ({
  readiness: score,
  readinessStatus: 'scored',
  readinessBand: band,
  verdict,
  readinessComponents: scoring('scored', nights, components),
  recoveryBaseline: { average: 76, nightsScored: 28 },
  strapReadiness: strapRead({ hrv: 84, skinTemp: 99, restingHr: 52, breathing: 100 }, ['restingHr']),
});

export const unscored = (status: string, nights: number) => ({ readinessStatus: status, readinessComponents: scoring(status, nights) });

export const CONTRIBUTORS = [
  component('hrv', { value: 52, delta: 4, effect: 'helping' }),
  component('hrv_balance', { value: Math.log(50), effect: 'normal' }),
  component('sleeping_hr', { value: 54, delta: 2, effect: 'holdingBackALittle' }),
  component('sleep', { value: 80 }),
  component('skin_temp', { value: 34.2, effect: 'holdingBack' }),
  component('resp_rate', { value: 14.6, effect: 'normal' }),
  component('load', { value: 61 }),
  component('something_new', { value: 1, effect: 'helping' }),
];

/** 22 Dec is full, 21 is nearly empty, 20 has no row, 19 has readings and no score, 18 is an older server's state, 17 has only a nap. */
export function seed(server: FakeServer) {
  server.days = [
    day('2026-11-10', { steps: 4321, ...scored(40, 'low', 'Rest', 20) }),
    day('2026-12-17', { steps: 1000, stressAvg: 41, ...scored(62, 'fair', 'Easy', 36) }),
    day('2026-12-18', { ...unscored('calibrating', 9) }),
    day('2026-12-19', {
      steps: 3001,
      readinessStatus: 'no_data',
      readinessComponents: scoring('no_data', 36, [component('hrv', { value: 47, delta: -1, effect: 'normal' })]),
    }),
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
      ...scored(78, 'good', 'Train', 41, CONTRIBUTORS),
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

export const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
export const group = (page: Page, name: string | RegExp) => page.getByRole('group', { name, exact: true });
export const picker = (page: Page) => region(page, 'Pick a day');
export const dot = (page: Page, label: string) => picker(page).getByRole('button', { name: label, exact: true });
export const previous = (page: Page) => page.getByRole('button', { name: 'Previous 30 days' });
export const next = (page: Page) => page.getByRole('button', { name: 'Next 30 days' });
export const tab = (page: Page, name: string) => page.getByRole('tab', { name });
export const reads = (server: FakeServer, path: string) => server.sent(path).map((request) => request.query);
export const sidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

export async function open(page: Page, server: FakeServer) {
  await page.clock.setFixedTime(NOW);
  const saved = JSON.stringify({ url: SERVER, serverId: 'server-1', token: server.issueToken() });
  await page.addInitScript((value) => localStorage.setItem('heliolytics.server', value), saved);
  await page.goto('/dashboard/');
  await expect(tab(page, 'Overview')).toHaveAttribute('aria-selected', 'true');
}

export async function noBrokenValues(page: Page) {
  await expect(page.getByRole('main')).not.toContainText(/NaN|\bnull\b|undefined/);
}

/** The return to the page that makes old data be read again. */
export async function comeBack(page: Page) {
  await page.clock.setFixedTime(new Date(Date.parse(NOW) + 6 * 60_000));
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
}
