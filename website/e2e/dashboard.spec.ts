import { expect, test, type Locator, type Page } from '@playwright/test';
import { anchorFromDate, buildDemo, DEMO_SEED, type DemoDay } from '@shared/lib/demo';

// Same anchor rule as next.config.mjs, so the expected values come from the dataset the build exported.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre, post } = buildDemo({ seed: DEMO_SEED, anchor });
const LAST = pre.days.length - 1;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

const BAND = { good: 'good', fair: 'fair', low: 'low' } as const;
const BAND_WORD = { good: 'Good', fair: 'Fair', low: 'Low' } as const;

function dotLabel(day: DemoDay): string {
  const { readiness } = day;
  if (readiness.status === 'scored' && readiness.band) return `${short(day.date)}, readiness ${readiness.score}, ${BAND[readiness.band]}`;
  const words = { calibrating: 'readiness calibrating', no_baseline: 'no baseline', no_data: 'no data', pending: 'readiness scoring soon', scored: '' };
  return `${short(day.date)}, ${words[readiness.status]}`;
}

function average(values: (number | null)[]): number | null {
  const known = values.filter((value): value is number => value !== null);
  return known.length === 0 ? null : Math.round(known.reduce((sum, value) => sum + value, 0) / known.length);
}

const windowOf = (endIndex: number, length: number) => pre.days.slice(endIndex - length + 1, endIndex + 1);

function dash(page: Page): Locator {
  return page.getByRole('region', { name: 'Interactive demo dashboard (sample data)' });
}

const dot = (page: Page, day: DemoDay) => dash(page).getByRole('button', { name: dotLabel(day), exact: true });
const stat = (page: Page, name: string) => dash(page).getByRole('group', { name, exact: true });

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/');
  await expect(dash(page)).toBeVisible();
  // The replica is server-rendered and then hydrated from its own lazy chunk; React tags the DOM once that has happened.
  // Clicking earlier can be lost, and the chunk request must not land inside a "no network" assertion.
  await expect.poll(() => dash(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber')))).toBe(true);
}

async function stepBack(page: Page, times: number) {
  for (let i = 0; i < times; i += 1) await dash(page).getByRole('button', { name: /^Previous \d+ days$/ }).click();
}

test('opens on Overview, the latest day, 30 days and pre-sync data', async ({ page }) => {
  await open(page);
  const view = dash(page);
  await expect(view.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  await expect(view.getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
  const latest = pre.days[LAST]!;
  await expect(dot(page, latest)).toHaveAttribute('aria-current', 'date');
  await expect(view.getByRole('group', { name: 'Readiness score: not available, scoring soon' })).toBeVisible();
  await expect(view.getByText(`Data through ${short(pre.coverage.dataThrough)}`)).toBeVisible();
  await expect(view.getByText(`${pre.coverage.streams} data streams`)).toBeVisible();
  await expect(view.getByText('Sample data', { exact: true })).toBeVisible();
  await expect(view.getByRole('button', { name: 'Next 30 days' })).toBeDisabled();
  await expect(view.getByText('Latest day reached')).toBeVisible();
  expect(post.coverage.streams).not.toBe(pre.coverage.streams);
});

test('picking a dot shows the dataset values for that day, with no network request', async ({ page }) => {
  await open(page);
  await page.waitForLoadState('networkidle');
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  const scored = pre.days.slice(LAST - 29, LAST).filter((day) => day.readiness.status === 'scored');
  expect(scored.length).toBeGreaterThan(3);
  for (const day of [scored[0]!, scored[Math.floor(scored.length / 2)]!, scored.at(-1)!]) {
    const { readiness } = day;
    await dot(page, day).click();
    await expect(dot(page, day)).toHaveAttribute('aria-current', 'date');
    const view = dash(page);
    await expect(view.getByRole('group', { name: `Readiness score: ${readiness.score} of 100, ${BAND_WORD[readiness.band!]}` })).toBeVisible();
    await expect(view.getByRole('region', { name: 'Readiness' })).toContainText(readiness.verdict!);
    await expect(view.getByRole('region', { name: 'Readiness' })).toContainText(`${readiness.baselineNights} baseline nights`);
    const read = view.getByRole('region', { name: 'Daily read' });
    await expect(read).toContainText(`Readiness ${readiness.score} of 100`);
    await expect(read).toContainText(`HRV ${day.hrv} ms, `);
    await expect(read).toContainText('min asleep.');
    const contributors = view.getByRole('region', { name: 'Contributors' });
    await expect(contributors.getByRole('listitem')).toHaveCount(7);
    const hrv = readiness.contributors.find((entry) => entry.name === 'hrv')!;
    await expect(contributors.getByRole('listitem').filter({ has: page.getByText('HRV', { exact: true }) })).toContainText(`${hrv.value} ms`);
    await expect(stat(page, `PAI: ${day.pai} pts`)).toBeVisible();
    await expect(stat(page, `Training load: ${day.trimp} TRIMP`)).toBeVisible();
    await expect(stat(page, `Workout calories: ${day.workoutCalories} kcal`)).toBeVisible();
  }
  expect(requests).toEqual([]);
});

test('changing the range updates the averages to the dataset values', async ({ page }) => {
  await open(page);
  for (const length of [30, 7]) {
    await dash(page).getByRole('radio', { name: `Last ${length} days` }).click();
    const days = windowOf(LAST, length);
    await expect(dash(page).getByText(`Average over ${length} days to ${short(anchor)}`)).toBeVisible();
    await expect(stat(page, `Avg steps: ${average(days.map((day) => day.steps))} / day`)).toBeVisible();
    await expect(stat(page, `Avg readiness: ${average(days.map((day) => day.readiness.score))} of 100`)).toBeVisible();
    await expect(stat(page, `Avg stress: ${average(days.map((day) => day.stress?.average ?? null))} of 100`)).toBeVisible();
    const asleep = average(
      days.map((day) => (day.sleep.main ? day.sleep.main.stages.deep + day.sleep.main.stages.light + day.sleep.main.stages.rem : null)),
    )!;
    await expect(stat(page, `Avg sleep: ${Math.floor(asleep / 60)} h ${asleep % 60} min`)).toBeVisible();
  }
});

test('the window stepper moves by the range, stays in the year and disables at both limits with a reason', async ({ page }) => {
  await open(page);
  const view = dash(page);
  const prev = view.getByRole('button', { name: 'Previous 30 days' });
  const next = view.getByRole('button', { name: 'Next 30 days' });

  await prev.click();
  const oneBack = pre.days[LAST - 30]!;
  await expect(view.getByText(`Average over 30 days to ${short(oneBack.date)}`)).toBeVisible();
  await expect(dot(page, oneBack)).toHaveAttribute('aria-current', 'date');
  await expect(next).toBeEnabled();
  await expect(view.getByText('Latest day reached')).toHaveCount(0);

  await stepBack(page, 11);
  await expect(prev).toBeDisabled();
  await expect(view.getByText('Start of history')).toBeVisible();
  const firstWindowEnd = pre.days[29]!;
  await expect(view.getByText(`Average over 30 days to ${short(firstWindowEnd.date)}`)).toBeVisible();

  await next.click();
  await expect(view.getByText('Start of history')).toHaveCount(0);
  await expect(prev).toBeEnabled();
  for (let i = 0; i < 11; i += 1) await next.click();
  await expect(next).toBeDisabled();
  await expect(view.getByText('Latest day reached')).toBeVisible();
  await expect(view.getByText(`Average over 30 days to ${short(anchor)}`)).toBeVisible();
});

test('calibrating, no-baseline and no-data days show their own states and no score; zero stays 0 and null reads n/a', async ({ page }) => {
  await open(page);
  const view = dash(page);
  await stepBack(page, 12);
  await expect(view.getByText('Start of history')).toBeVisible();

  const calibrating = pre.days.find((day) => day.readiness.status === 'calibrating' && day.pai !== null)!;
  await dot(page, calibrating).click();
  await expect(view.getByRole('group', { name: 'Readiness score: not available, learning' })).toBeVisible();
  await expect(view.getByRole('region', { name: 'Daily read' })).toContainText('Readiness is calibrating');
  await expect(view.getByRole('region', { name: 'Contributors' })).toContainText('No score for this day');
  await expect(view.getByRole('region', { name: 'Readiness' })).not.toContainText('of 100');

  const zeroPai = pre.days.slice(0, 30).find((day) => day.pai === 0)!;
  await dot(page, zeroPai).click();
  await expect(stat(page, 'PAI: 0 pts')).toBeVisible();

  await view.getByRole('button', { name: 'Next 30 days' }).click();
  const noData = pre.days.slice(30, 60).find((day) => day.readiness.status === 'no_data')!;
  await dot(page, noData).click();
  await expect(view.getByRole('group', { name: 'Readiness score: not available, no data' })).toBeVisible();
  await expect(view.getByRole('region', { name: 'Daily read' })).toContainText('Insufficient nightly HRV');
  await expect(stat(page, 'PAI: n/a')).toBeVisible();
  await expect(stat(page, 'Training load: n/a')).toBeVisible();

  await view.getByRole('button', { name: 'Next 30 days' }).click();
  const noBaseline = pre.days.slice(60, 90).find((day) => day.readiness.status === 'no_baseline')!;
  await dot(page, noBaseline).click();
  await expect(view.getByRole('group', { name: 'Readiness score: not available, no baseline' })).toBeVisible();
  await expect(view.getByRole('region', { name: 'Daily read' })).toContainText('Not enough recent baseline nights');
});

test('tabs switch views and Sleep, Activity and Vitals open as framed views', async ({ page }) => {
  await open(page);
  const view = dash(page);
  for (const name of ['Sleep', 'Activity', 'Vitals']) {
    await view.getByRole('tab', { name }).click();
    await expect(view.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
    await expect(view.getByRole('region', { name })).toBeVisible();
    await expect(view.getByRole('region', { name: 'Readiness', exact: true })).toHaveCount(0);
  }
  await view.getByRole('tab', { name: 'Overview' }).click();
  await expect(view.getByRole('region', { name: 'Readiness', exact: true })).toBeVisible();
});

test('everything works by keyboard with a visible focus ring', async ({ page }) => {
  await open(page);
  const view = dash(page);
  const days = pre.days;

  // Dots: arrow moves focus, Enter selects.
  await dot(page, days[LAST]!).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(dot(page, days[LAST - 1]!)).toBeFocused();
  const ring = await dot(page, days[LAST - 1]!).evaluate((el) => getComputedStyle(el).boxShadow);
  expect(ring).not.toBe('none');
  await page.keyboard.press('ArrowUp');
  await expect(dot(page, days[LAST - 11]!)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dot(page, days[LAST - 11]!)).toHaveAttribute('aria-current', 'date');
  const picked = days[LAST - 11]!;
  if (picked.readiness.score !== null) {
    await expect(view.getByRole('group', { name: new RegExp(`^Readiness score: ${picked.readiness.score} of 100`) })).toBeVisible();
  }

  // Range toggle: arrow then it selects.
  await view.getByRole('radio', { name: 'Last 30 days' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(view.getByRole('radio', { name: 'Last 7 days' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(view.getByRole('radio', { name: 'Last 7 days' })).toBeChecked();

  // Stepper buttons.
  const prev = view.getByRole('button', { name: 'Previous 7 days' });
  await prev.focus();
  await page.keyboard.press('Enter');
  await expect(view.getByText(`Average over 7 days to ${short(days[LAST - 7]!.date)}`)).toBeVisible();

  // Tabs.
  await view.getByRole('tab', { name: 'Overview' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(view.getByRole('tab', { name: 'Sleep' })).toHaveAttribute('aria-selected', 'true');
});

test('chart points are reachable by keyboard and show date and value', async ({ page }) => {
  await open(page);
  const chart = dash(page).getByRole('group', { name: 'Steps chart' });
  await expect(chart).toBeVisible();
  const surface = chart.locator('svg.recharts-surface');
  await surface.focus();
  await page.keyboard.press('ArrowRight');
  const tooltip = chart.locator('.recharts-tooltip-wrapper');
  await expect(tooltip).toContainText(/steps/);
  await expect(tooltip).toContainText(/\d{1,2} [A-Z][a-z]{2}/);
});

test('reload restores Overview, the latest day, 30 days and pre-sync data', async ({ page }) => {
  await open(page);
  const view = dash(page);
  await view.getByRole('radio', { name: 'Last 7 days' }).click();
  await stepBack(page, 3);
  await view.getByRole('tab', { name: 'Vitals' }).click();
  await page.reload();
  await expect(view.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  await expect(view.getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
  await expect(dot(page, pre.days[LAST]!)).toHaveAttribute('aria-current', 'date');
  await expect(view.getByText(`${pre.coverage.streams} data streams`)).toBeVisible();
});

test('under reduced motion a tab change shows the new view at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await dash(page).getByRole('tab', { name: 'Activity' }).click();
  await expect(dash(page).getByRole('region', { name: 'Activity' })).toBeVisible({ timeout: 300 });
});

for (const width of [390, 768, 1280, 1440]) {
  test(`no horizontal overflow at ${width}`, async ({ page }) => {
    await open(page, width);
    const check = async () => {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      const inner = await dash(page).evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(inner).toBeLessThanOrEqual(0);
    };
    await check();
    await dash(page).getByRole('radio', { name: 'Last 7 days' }).click();
    await stepBack(page, 2);
    await check();
    await dash(page).getByRole('tab', { name: 'Vitals' }).click();
    await check();
  });
}
