import { expect, test, type Page } from '@playwright/test';
import { addDays, anchorFromDate, buildDemo, DEMO_SEED, parseDay } from '@shared/lib/demo';
import { trendsView, TREND_METRICS, TREND_PERIODS, type TrendMetricId, type TrendPeriodId } from '../lib/views';
import { count, formatDayLong } from '@shared/lib/format';
import { PERIOD_NAME, trendValue } from '../components/phone/trends/format';

// Same anchor rule as next.config.mjs, so the expected values come from the dataset the build exported.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre } = buildDemo({ seed: DEMO_SEED, anchor });
const LATEST = pre.days[pre.days.length - 1]!;

function phone(page: Page) {
  return page.getByRole('region', { name: 'Interactive demo of the Heliolytics Android app (sample data)' });
}

function screen(page: Page) {
  return page.locator('[data-phone-screen]');
}

/** The replica hydrates from its own chunk; a click before that is lost. */
async function hydrated(page: Page) {
  await expect
    .poll(() => screen(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber'))))
    .toBe(true);
}

async function open(page: Page, id: string, width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto(`/#phone=${id}`);
  await expect(phone(page)).toBeVisible();
  await hydrated(page);
  await phone(page).scrollIntoViewIfNeeded();
}

/** The hero's accessible name, exactly as Trends builds it from the view. */
function heroName(metric: TrendMetricId, period: TrendPeriodId): string | null {
  const result = trendsView(pre, LATEST.date, metric, period);
  if (result.status !== 'ok') return null;
  const hero = period === 'day' ? result.value.summary.today : result.value.summary.average;
  const reading = trendValue(metric, hero);
  const unit = result.value.unit ? ` ${result.value.unit}` : '';
  return `${result.value.label}, ${PERIOD_NAME[period].toLowerCase()}, ${reading}${unit}`;
}

async function expectReading(page: Page, metric: TrendMetricId, period: TrendPeriodId) {
  const name = heroName(metric, period);
  if (name === null) {
    await expect(screen(page).getByText('No trend data yet')).toBeVisible();
    return;
  }
  await expect(screen(page).getByRole('group', { name, exact: true })).toBeVisible();
}

function weekdayOf(date: string): number {
  const [year, month, day] = parseDay(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function weekStart(date: string): string {
  return addDays(date, -((weekdayOf(date) + 6) % 7));
}

type ListRow = { date: string; title: string; start: string; auto: boolean };

/** Every row the list draws in the 30-day window: recorded workouts and automatic walks and runs. */
function recordedRows(): ListRow[] {
  const from = addDays(LATEST.date, -29);
  return pre.days
    .filter((day) => day.date >= from && day.date <= LATEST.date)
    .flatMap((day): ListRow[] => [
      ...day.workouts.map((workout) => ({
        date: day.date,
        title: workout.sport,
        start: workout.start,
        auto: false,
      })),
      ...day.movement.map((movement) => ({
        date: day.date,
        title: movement.kind,
        start: movement.start,
        auto: true,
      })),
    ])
    .sort((a, b) => b.start.localeCompare(a.start));
}

test('Trends only offers supported periods and falls back to Day when switching metrics', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, 'trends');
  await expect(screen(page).getByText('Trends', { exact: true })).toBeVisible();

  for (const [index, metric] of TREND_METRICS.entries()) {
    if (index > 0) await screen(page).getByRole('button', { name: 'Next metric' }).click();
    const dayOnly = ['heartRate', 'avgHr', 'efficiency'].includes(metric.id);
    const hasYear = ['recovery', 'sleep', 'stress', 'hrv', 'rhr'].includes(metric.id);
    if (dayOnly) await expect(screen(page).getByRole('radio', { name: 'Day', exact: true })).toBeChecked();
    for (const period of TREND_PERIODS) {
      const toggle = screen(page).getByRole('radio', { name: period.label, exact: true });
      if ((dayOnly && period.id !== 'day') || (period.id === 'year' && !hasYear)) {
        await expect(toggle).toBeDisabled();
        continue;
      }
      await toggle.click();
      await expect(toggle).toBeChecked();
      await expectReading(page, metric.id, period.id);
    }
  }
  // In bed and Recovery both support six months, so the selection survives.
  await screen(page).getByRole('button', { name: 'Next metric' }).click();
  await expectReading(page, 'recovery', 'sixMonths');
  await screen(page).getByRole('radio', { name: 'W', exact: true }).click();
  await expectReading(page, 'recovery', 'week');
});

test('period switching keeps the metric and matches the view on Day, W, M, 6M and Y', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, 'trends');
  await screen(page).getByRole('button', { name: 'Next metric' }).click();
  await expectReading(page, 'sleep', 'week');

  for (const period of ['day', 'week', 'month', 'sixMonths', 'year'] as const) {
    const label = { day: 'Day', week: 'W', month: 'M', sixMonths: '6M', year: 'Y' }[period];
    const toggle = screen(page).getByRole('radio', { name: label, exact: true });
    await toggle.click();
    await expect(toggle).toBeChecked();
    await expectReading(page, 'sleep', period);
  }
});

test('chart points are inspectable by pointer and keyboard', async ({ page }) => {
  await open(page, 'trends');
  await screen(page).getByRole('radio', { name: 'M', exact: true }).click();
  await expectReading(page, 'recovery', 'month');

  const chart = screen(page).getByRole('application');
  await chart.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const tooltip = screen(page).locator('.recharts-tooltip-wrapper');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText('Recovery');
  await expect(tooltip).toContainText('%');

  const box = await chart.boundingBox();
  if (!box) throw new Error('No chart box');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(tooltip).toBeVisible();

  // The chart has a text alternative with the range and the key values.
  await expect(screen(page).getByText(/Recovery, Month: .*average .*lowest .*highest /)).toHaveCount(1);
});

test('the visit keeps metric and period; a reload resets them', async ({ page }) => {
  await open(page, 'trends');
  await screen(page).getByRole('button', { name: 'Next metric' }).click();
  await screen(page).getByRole('radio', { name: 'M', exact: true }).click();
  await expectReading(page, 'sleep', 'month');

  await screen(page).getByRole('button', { name: 'Back' }).last().click();
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
  await phone(page).getByRole('navigation', { name: 'Phone tabs' }).getByRole('button', { name: 'Trends' }).click();
  await expectReading(page, 'sleep', 'month');

  await page.reload();
  await expect(phone(page)).toBeVisible();
  await hydrated(page);
  await phone(page).scrollIntoViewIfNeeded();
  await expectReading(page, 'recovery', 'week');
});

test('HRV’s M opens Trends on HRV for a month', async ({ page }) => {
  await open(page, 'hrv');
  await screen(page).getByRole('button', { name: 'M', exact: true }).click();
  await expect(screen(page).getByRole('button', { name: 'HRV', exact: true }).last()).toHaveAttribute('aria-pressed', 'true');
  await expect(screen(page).getByRole('radio', { name: 'M', exact: true })).toBeChecked();
  await expectReading(page, 'hrv', 'month');
});

test('Stress’s See trends opens Trends on Stress', async ({ page }) => {
  await open(page, 'stress');
  await screen(page).getByRole('button', { name: 'See trends ›' }).click();
  await expect(screen(page).getByRole('button', { name: 'Stress', exact: true }).last()).toHaveAttribute('aria-pressed', 'true');
  await expectReading(page, 'stress', 'week');
});

test('an All metrics row without its own page opens its Trends metric', async ({ page }) => {
  await open(page, 'all-metrics');
  await screen(page).getByRole('button', { name: /^Resting HR/ }).click();
  await expect(screen(page).getByRole('button', { name: 'RHR', exact: true }).last()).toHaveAttribute('aria-pressed', 'true');
  await expect(screen(page).getByRole('radio', { name: 'W', exact: true })).toBeChecked();
  await expectReading(page, 'rhr', 'week');
});

test('Your week shows the week rings, step dots and the week numbers', async ({ page }) => {
  await open(page, 'your-week');
  await expect(screen(page).getByText('Your week', { exact: true })).toBeVisible();

  const start = weekStart(LATEST.date);
  const columns = screen(page).getByRole('group', { name: 'Steps a day over the week' }).getByRole('group');
  await expect(columns).toHaveCount(7);
  const weekSteps = Array.from({ length: 7 }, (_, offset) => pre.days.find((day) => day.date === addDays(start, offset))?.steps ?? null);
  const recorded = weekSteps.filter((value): value is number => value !== null);
  const busiestIndex = recorded.length === 0 ? -1 : weekSteps.indexOf(Math.max(...recorded));

  for (let offset = 0; offset < 7; offset += 1) {
    const date = addDays(start, offset);
    const record = pre.days.find((day) => day.date === date);
    const steps = record?.steps ?? null;
    const goalMet = steps !== null && steps >= 8000;
    const label = `${formatDayLong(date)}, ${steps === null ? 'no reading' : `${count(steps)} steps`}${goalMet ? ', goal met' : ''}`;
    const column = columns.nth(offset);
    await expect(column).toHaveAttribute('aria-label', label);
    const dots = steps === null ? 0 : Math.min(7, Math.round(steps / 2000));
    // One ring, plus one svg dot per filled slot; the accent day's dots are plain chips.
    const svgDots = offset === busiestIndex ? 0 : dots;
    await expect(column.locator('svg')).toHaveCount(1 + svgDots);
  }

  const average = Math.round(recorded.reduce((sum, value) => sum + value, 0) / recorded.length);
  await expect(screen(page).getByRole('group', { name: `${count(average)} steps a day` })).toBeVisible();
  await expect(screen(page).getByText('1 dot = 2,000 steps')).toBeVisible();
  await expect(screen(page).getByText('The week in numbers')).toBeVisible();
  await expect(screen(page).getByText('Against last week')).toBeVisible();

  // The Workouts tile opens the list, and back returns to the week.
  await screen(page).getByRole('button', { name: 'All workouts' }).click();
  await expect(screen(page).getByText('Workouts', { exact: true }).last()).toBeVisible();
  await screen(page).getByRole('button', { name: 'Back' }).last().click();
  await expect(screen(page).getByText('Your week', { exact: true })).toBeVisible();
});

test('All workouts lists the last 30 days, filters and opens a workout', async ({ page }) => {
  await open(page, 'all-workouts');
  await expect(screen(page).getByText('Workouts', { exact: true })).toBeVisible();

  const all = recordedRows();
  const rowButtons = screen(page).getByRole('button', { name: / kcal$/ });
  await expect(rowButtons).toHaveCount(all.length);
  await expect(screen(page).getByRole('group', { name: `${all.length} workouts in the last 30 days` })).toBeVisible();

  const runs = all.filter((row) => row.title.toLowerCase().includes('run'));
  await screen(page).getByRole('button', { name: 'Run', exact: true }).click();
  await expect(screen(page).getByRole('button', { name: 'Run', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(screen(page).getByRole('group', { name: `${runs.length} runs in the last 30 days` })).toBeVisible();
  await expect(screen(page).getByRole('button', { name: / kcal$/ })).toHaveCount(runs.length);

  await screen(page).getByRole('button', { name: 'All', exact: true }).click();
  const first = screen(page).getByRole('button', { name: / kcal$/ }).first();
  await first.click();
  await expect(screen(page).getByText('Workout', { exact: true }).last()).toBeVisible();
  await screen(page).getByRole('button', { name: 'Back' }).last().click();
  await expect(screen(page).getByText('Workouts', { exact: true }).last()).toBeVisible();

  // The editor is its own screen; adding and editing open it.
  await screen(page).getByRole('button', { name: 'Add workout' }).click();
  await expect(screen(page).locator('[data-phone-title]').last()).toHaveText('Edit workout');
  await screen(page).getByRole('button', { name: 'Back' }).last().click();
  await screen(page).getByRole('button', { name: /^Edit .* workout$/ }).first().click();
  await expect(screen(page).locator('[data-phone-title]').last()).toHaveText('Edit workout');
});

test('the Walk filter lists the strap’s automatic walks, marked Auto', async ({ page }) => {
  await open(page, 'all-workouts');
  const walks = recordedRows().filter((row) => row.title.toLowerCase().includes('walk'));
  expect(walks.length).toBeGreaterThan(0);

  await screen(page).getByRole('button', { name: 'Walk', exact: true }).click();
  await expect(screen(page).getByRole('button', { name: 'Walk', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(screen(page).getByRole('group', { name: `${walks.length} walks in the last 30 days` })).toBeVisible();
  const rows = screen(page).getByRole('button', { name: / kcal$/ });
  await expect(rows).toHaveCount(walks.length);
  await expect(rows.first()).toHaveAccessibleName(/^Walk automatic, /);
  await expect(screen(page).getByText('Auto', { exact: true }).first()).toBeVisible();
});

for (const width of [390, 1440]) {
  test(`no horizontal overflow at ${width}`, async ({ page }) => {
    await open(page, 'trends', width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await expect.poll(() => screen(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

    await screen(page).getByRole('button', { name: 'Your week' }).click();
    await expect(screen(page).getByText('Your week', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await expect.poll(() => screen(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

    await screen(page).getByRole('button', { name: 'All workouts' }).click();
    await expect(screen(page).getByText('Workouts', { exact: true }).last()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await expect.poll(() => screen(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
}
