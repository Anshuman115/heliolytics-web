import { expect, test, type Locator, type Page } from '@playwright/test';
import { addDays } from '@shared/lib/demo';
import { anchorFromDate, buildDemo, DEMO_SEED } from '@shared/lib/demo';
import {
  activeMinutesView,
  allMetricsView,
  distanceView,
  energyView,
  floorsView,
  habitAgeView,
  heartPointsView,
  onYourFeetView,
  recoveryTimeView,
  regularityView,
  stepsView,
  vo2MaxView,
  yourNormalView,
} from '../lib/views';
import { nightVitalsView } from '../lib/views/day/night-vitals';

// Same anchor rule as next.config.mjs, so expected values come from the dataset the build exported.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre } = buildDemo({ seed: DEMO_SEED, anchor });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The first day with prior history: one day after the dataset starts. */
const EARLY = addDays(pre.days[0]!.date, 1);
const [EARLY_YEAR, EARLY_MONTH, EARLY_DATE] = EARLY.split('-').map(Number) as [number, number, number];
const EARLY_LABEL = `${WEEKDAYS[new Date(`${EARLY}T00:00:00Z`).getUTCDay()]} ${EARLY_DATE} ${MONTHS[EARLY_MONTH - 1]}`;
const EARLY_ORDINAL =
  EARLY_DATE % 10 === 1 && EARLY_DATE !== 11
    ? 'st'
    : EARLY_DATE % 10 === 2 && EARLY_DATE !== 12
      ? 'nd'
      : EARLY_DATE % 10 === 3 && EARLY_DATE !== 13
        ? 'rd'
        : 'th';
const EARLY_ACCESSIBLE = new RegExp(
  `${FULL_MONTHS[EARLY_MONTH - 1]} ${EARLY_DATE}${EARLY_ORDINAL}, ${EARLY_YEAR}`,
);

const phoneNumberValue = (value: number) => Math.round(value).toLocaleString('en-US');
const oneDecimal = (value: number) => value.toFixed(1);
const onFeetDuration = (minutes: number) =>
  `${Math.floor(minutes / 60)}h ${String(Math.round(minutes) % 60).padStart(2, '0')}m`;

function phone(page: Page): Locator {
  return page.getByRole('region', { name: 'Interactive demo of the Heliolytics Android app (sample data)' });
}

function screen(page: Page): Locator {
  return page.locator('[data-phone-screen]');
}

async function hydrated(page: Page) {
  await expect(phone(page)).toBeVisible();
  await expect
    .poll(() => screen(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber'))))
    .toBe(true);
}

async function openScreen(page: Page, id: string) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`/?wp11=${encodeURIComponent(id)}#phone=${id}`);
  await hydrated(page);
  await phone(page).scrollIntoViewIfNeeded();
}

/** Transitions keep the outgoing screen mounted for 220 ms; wait for them to settle. */
async function settle(page: Page) {
  await page.waitForTimeout(400);
}

async function openToday(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/?wp11=today');
  await hydrated(page);
  await phone(page).scrollIntoViewIfNeeded();
}

/** The metric page's expected hero text and dots-grid name, read from the same views the UI reads. */
function expectations() {
  const steps = stepsView(pre, anchor);
  const heartPoints = heartPointsView(pre, anchor);
  const activeMinutes = activeMinutesView(pre, anchor);
  const floors = floorsView(pre, anchor);
  const onFeet = onYourFeetView(pre, anchor);
  const distance = distanceView(pre, anchor);
  const regularity = regularityView(pre, anchor, 7);
  const vo2 = vo2MaxView(pre, anchor);
  const normal = yourNormalView(pre, anchor);
  const recover = recoveryTimeView(pre, anchor);
  const vitals = nightVitalsView(pre, anchor);
  const habit = habitAgeView(pre, anchor);
  const all = allMetricsView(pre, anchor);
  const energy = energyView(pre, anchor);

  const disturbance = all.status === 'ok' ? all.value.rows.find((row) => row.id === 'disturbances') : undefined;

  let shared = 0;
  const pair: { hrv: number | null; sleep: number | null }[] = [];
  for (let offset = 29; offset >= 0; offset -= 1) {
    const view = allMetricsView(pre, addDays(anchor, -offset));
    if (view.status !== 'ok') {
      pair.push({ hrv: null, sleep: null });
      continue;
    }
    const hrv = view.value.rows.find((row) => row.id === 'hrv')?.value ?? null;
    const sleep = view.value.rows.find((row) => row.id === 'sleep')?.value ?? null;
    pair.push({ hrv, sleep });
    if (hrv !== null && sleep !== null) shared += 1;
  }

  return [
    {
      id: 'health-energy',
      title: 'Energy',
      dots: 'Energy over the last 30 days',
      hero: energy.status === 'ok' ? String(energy.value.now) : 'After your first night',
      figure: energy.status === 'ok',
    },
    {
      id: 'health-steps',
      title: 'Steps',
      dots: 'Steps over the last 30 days',
      hero: steps.status === 'ok' ? phoneNumberValue(steps.value.total) : 'No steps recorded',
      figure: steps.status === 'ok',
    },
    {
      id: 'health-heart-points',
      title: 'Heart points',
      dots: 'Heart points over the last 30 days',
      hero: heartPoints.status === 'ok' ? String(heartPoints.value.points) : 'No points in 7 days',
      figure: heartPoints.status === 'ok',
    },
    {
      id: 'health-active-minutes',
      title: 'Active minutes',
      dots: 'Active minutes over the last 30 days',
      hero: activeMinutes.status === 'ok' ? String(activeMinutes.value.total) : 'No active minutes',
      figure: activeMinutes.status === 'ok',
    },
    {
      id: 'health-floors',
      title: 'Floors',
      dots: 'Floors over the last 30 days',
      hero: floors.status === 'ok' ? phoneNumberValue(floors.value.total) : 'No floors counted yet',
      figure: floors.status === 'ok',
    },
    {
      id: 'health-on-your-feet',
      title: 'On your feet',
      dots: 'Time on your feet over the last 30 days',
      hero: onFeet.status === 'ok' ? onFeetDuration(onFeet.value.onFeetMin) : 'No posture data yet',
      figure: onFeet.status === 'ok',
    },
    {
      id: 'health-distance',
      title: 'Distance',
      dots: 'Distance over the last 30 days',
      hero: distance.status === 'ok' ? oneDecimal(distance.value.km) : 'Nothing to show',
      figure: distance.status === 'ok',
    },
    {
      id: 'health-regularity',
      title: 'Regularity',
      dots: 'Regularity over the last 30 nights',
      hero: regularity.status === 'ok' ? String(regularity.value.index) : 'No regularity scores',
      figure: regularity.status === 'ok',
    },
    {
      id: 'health-vo2-max',
      title: 'VO2 max',
      dots: 'VO2 max over the last 30 days',
      hero: vo2.status === 'ok' ? oneDecimal(vo2.value.value) : 'After a run or brisk walk',
      figure: vo2.status === 'ok',
    },
    {
      id: 'health-your-normal',
      title: 'Your normal',
      dots:
        normal.status === 'ok' ? 'Nights counted towards your normal' : 'Baseline nights counted over the last 30 nights',
      hero:
        normal.status === 'ok'
          ? String(normal.value.signals.filter((signal) => signal.zone === 'normal').length)
          : 'Nothing to show',
      figure: normal.status === 'ok',
    },
    {
      id: 'health-compare',
      title: 'Compare',
      dots: 'Days with both metrics over the last 30 days',
      hero: String(shared),
      figure: true,
    },
    {
      id: 'health-time-to-recover',
      title: 'Time to recover',
      dots: 'Hours left to recover over the last 30 days',
      hero:
        recover.status === 'ok' && recover.value.workoutId !== null
          ? recover.value.recovered
            ? 'Ready'
            : String(recover.value.hoursLeft)
          : 'No recent workout',
      figure: recover.status === 'ok' && recover.value.workoutId !== null,
    },
    {
      id: 'health-recovery-contributors',
      title: 'Recovery contributors',
      dots: 'Recovery score over the last 30 days',
      hero: 'Nothing to show.',
      figure: false,
    },
    {
      id: 'health-night-vitals',
      title: 'Night vitals',
      dots: 'Resting heart rate over the last 30 nights',
      hero:
        vitals.status === 'ok' && vitals.value.restingHr !== null ? String(vitals.value.restingHr) : 'No night heart rate',
      figure: vitals.status === 'ok',
    },
    {
      id: 'health-habit-age',
      title: 'Habit Age',
      dots: 'Days worn over the last 30 days',
      hero: habit.status === 'ok' ? oneDecimal(habit.value.age) : 'Not enough data',
      figure: habit.status === 'ok',
    },
    {
      id: 'health-breathing',
      title: 'Breathing',
      dots: 'Breathing disturbances over the last 30 nights',
      hero: disturbance?.value == null ? 'No summary' : oneDecimal(disturbance.value),
      figure: disturbance?.value != null,
    },
  ];
}

test('the All metrics list searches, matches a group, and opens every metric page with its view value', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await openToday(page);
  await phone(page).getByRole('button', { name: /All metrics/ }).click();
  await settle(page);
  await expect(screen(page).locator('header').first()).toContainText('All metrics');

  const search = screen(page).getByRole('textbox', { name: 'Search metrics' });
  await search.fill('steps');
  await expect(screen(page).getByText('Steps', { exact: true })).toBeVisible();
  await expect(screen(page).getByText('ACTIVITY', { exact: true })).toBeVisible();
  await expect(screen(page).getByText('Floors', { exact: true })).toHaveCount(0);

  await search.fill('zzz');
  await expect(screen(page).getByText('No metric called “zzz”')).toBeVisible();
  await expect(screen(page).getByRole('button', { name: 'Clear search' }).first()).toBeVisible();

  await screen(page).getByRole('button', { name: 'Clear search' }).first().click();
  await expect(search).toHaveValue('');

  await search.fill('sleep');
  await expect(screen(page).getByText('Group match')).toBeVisible();
  await expect(screen(page).getByText('Regularity', { exact: true })).toBeVisible();

  await search.fill('step');
  await screen(page).getByRole('button', { name: /^Steps/ }).click();
  await settle(page);
  await expect(screen(page).locator('header').first()).toContainText('Steps');
  await expect(screen(page).getByRole('group', { name: 'Steps over the last 30 days' })).toBeVisible();
  await screen(page).getByRole('button', { name: 'Back' }).last().click();
  await settle(page);
  await expect(screen(page).getByRole('textbox', { name: 'Search metrics' })).toHaveValue('step');

  expect(errors).toEqual([]);
});

test('every metric page opens with its view’s value and its 30-day dots', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const cases = expectations();

  for (const entry of cases) {
    await openScreen(page, entry.id);
    const body = screen(page);
    await expect(body.getByText(entry.title, { exact: true }).first()).toBeVisible();
    await expect(body.getByText(entry.hero, { exact: true }).first()).toBeVisible();
    await expect(body.getByRole('group', { name: entry.dots })).toBeVisible();
    if (entry.figure) {
      await expect(body.locator('figure')).toBeVisible();
    }
  }

  expect(errors).toEqual([]);
});

test('an early day shows the insufficient-data states and Back keeps the search', async ({ page }) => {
  await openToday(page);
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();

  await phone(page).getByRole('button', { name: 'Choose a day from the calendar' }).click();
  const previousMonth = screen(page).getByRole('button', { name: 'Go to the Previous Month' });
  const [anchorYear, anchorMonth] = anchor.split('-').map(Number) as [number, number];
  const monthsBack = (anchorYear - EARLY_YEAR) * 12 + (anchorMonth - EARLY_MONTH);
  for (let index = 0; index < monthsBack; index += 1) await previousMonth.click();
  await screen(page).getByRole('button', { name: EARLY_ACCESSIBLE }).click();
  await expect(phone(page).locator('header').first()).toContainText(EARLY_LABEL);

  await phone(page).getByRole('button', { name: /All metrics/ }).click();
  await settle(page);
  const search = screen(page).getByRole('textbox', { name: 'Search metrics' });
  await search.fill('regularity');
  await screen(page).getByRole('button', { name: /^Regularity/ }).click();
  await settle(page);

  const early = regularityView(pre, EARLY, 7);
  expect(early.status).toBe('insufficient');
  const have = early.status === 'insufficient' ? early.have : 0;
  const needed = early.status === 'insufficient' ? early.needed : 7;
  await expect(screen(page).getByText('No regularity scores')).toBeVisible();
  await expect(screen(page).getByText(`${have} of ${needed} nights`)).toBeVisible();
  await expect(screen(page).getByRole('group', { name: 'Regularity over the last 30 nights' })).toBeVisible();

  await screen(page).getByRole('button', { name: 'Back' }).last().click();
  await settle(page);
  await expect(screen(page).getByRole('textbox', { name: 'Search metrics' })).toHaveValue('regularity');

  await screen(page).getByRole('button', { name: 'Back' }).last().click();
  await settle(page);
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();

  await page.reload();
  await hydrated(page);
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
  await expect(screen(page).getByRole('textbox', { name: 'Search metrics' })).toHaveCount(0);
});

test('metric screens do not overflow at 390 or 1440', async ({ page }) => {
  for (const width of [390, 1440]) {
    for (const id of ['all-metrics', 'health-steps', 'health-breathing', 'health-compare']) {
      await openScreen(page, id);
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(150);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      const fits = await screen(page).evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
      expect(fits, `${id} at ${width}`).toBe(true);
    }
  }
});
