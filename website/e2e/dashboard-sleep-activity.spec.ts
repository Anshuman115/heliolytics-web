import { expect, test, type Locator, type Page } from '@playwright/test';
import { anchorFromDate, buildDemo, DEMO_SEED, type DemoDay, type SleepSession } from '@shared/lib/demo';

// Same anchor rule as next.config.mjs, so the expected values come from the dataset the build exported.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre } = buildDemo({ seed: DEMO_SEED, anchor });
const LAST = pre.days.length - 1;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

const clock = (iso: string) => iso.slice(11, 16);
const BAND = { good: 'good', fair: 'fair', low: 'low' } as const;

/** `7h 24m`, or `24m` under an hour, as the panel prints a duration. */
function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

/** The minute a session ends, read in IST from the start string. */
function endClock(start: string, minutes: number): string {
  const total = Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16)) + minutes;
  const local = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(local / 60)).padStart(2, '0')}:${String(local % 60).padStart(2, '0')}`;
}

function dotLabel(day: DemoDay): string {
  const { readiness } = day;
  if (readiness.status === 'scored' && readiness.band) return `${short(day.date)}, readiness ${readiness.score}, ${BAND[readiness.band]}`;
  const words = { calibrating: 'readiness calibrating', no_baseline: 'no baseline', no_data: 'no data', pending: 'readiness scoring soon', scored: '' };
  return `${short(day.date)}, ${words[readiness.status]}`;
}

function dash(page: Page): Locator {
  return page.getByRole('region', { name: 'Interactive demo dashboard (sample data)' });
}

const dot = (page: Page, day: DemoDay) =>
  dash(page).getByRole('button', { name: dotLabel(day), exact: true });
const view = (page: Page) => dash(page);
const sleepView = (page: Page) => dash(page).getByRole('region', { name: 'Sleep', exact: true });
const mainSession = (page: Page) => dash(page).getByRole('region', { name: 'Main session', exact: true });
const workoutsCard = (page: Page) => dash(page).getByRole('region', { name: 'Recorded workouts', exact: true });
const movementCard = (page: Page) => dash(page).getByRole('region', { name: 'Automatic movement', exact: true });

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/');
  await expect(dash(page)).toBeVisible();
  // The replica is server-rendered and then hydrated from its own lazy chunk; clicking earlier can be lost.
  await expect.poll(() => dash(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber')))).toBe(true);
}

async function openTab(page: Page, tab: 'Sleep' | 'Activity') {
  await view(page).getByRole('tab', { name: tab }).click();
  await expect(view(page).getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
  // The outgoing view stays mounted for the length of the transition.
  await expect(view(page).getByRole('region', { name: tab === 'Sleep' ? 'Activity' : 'Sleep', exact: true })).toHaveCount(0);
  await expect(view(page).getByRole('region', { name: tab, exact: true })).toBeVisible();
}

function firstDayInLastMonth(where: (day: DemoDay) => boolean): DemoDay {
  const day = pre.days.slice(LAST - 29, LAST + 1).find(where);
  if (!day) throw new Error('No day in the last 30 days matches the fixture');
  return day;
}

function napDay(): DemoDay {
  return firstDayInLastMonth((day) => day.sleep.naps.length > 0);
}

function mainSessionOf(day: DemoDay): SleepSession {
  const session = day.sleep.main;
  if (!session) throw new Error(`${day.date} has no main sleep session`);
  return session;
}

test('the Sleep tab shows the selected night’s stages, efficiency and time in bed from the dataset', async ({ page }) => {
  await open(page);
  const day = pre.days[LAST - 2]!;
  const session = mainSessionOf(day);
  await dot(page, day).click();
  await openTab(page, 'Sleep');

  const main = mainSession(page);
  await expect(main).toContainText(`${session.efficiency}% efficient`);
  await expect(main.getByText(duration(session.timeInBed), { exact: true }).first()).toBeVisible();
  await expect(main).toContainText(`${clock(session.start)} – ${clock(session.end)}`);

  const rows = main.getByRole('list', { name: 'Stage breakdown' });
  const stages = [
    ['Deep', session.stages.deep],
    ['REM', session.stages.rem],
    ['Light', session.stages.light],
    ['Awake', session.stages.wake],
  ] as const;
  for (const [label, minutes] of stages) {
    await expect(rows.getByRole('listitem').filter({ hasText: label }).first()).toContainText(duration(minutes));
  }

  const total = sleepView(page).getByRole('region', { name: 'Day total', exact: true });
  await expect(total).toContainText('Night sleep (no naps)');
  await expect(total).toContainText(duration(session.stages.deep + session.stages.light + session.stages.rem));
});

test('naps are listed apart from the main session and are not scored', async ({ page }) => {
  await open(page);
  const day = napDay();
  await dot(page, day).click();
  await openTab(page, 'Sleep');

  const naps = sleepView(page).getByRole('region', { name: 'Naps', exact: true });
  await expect(naps).toContainText(new RegExp(`${day.sleep.naps.length} naps?\\b`));
  for (const nap of day.sleep.naps) {
    await expect(naps).toContainText(`${clock(nap.start)} – ${clock(nap.end)}`);
    await expect(naps).toContainText(duration(nap.timeInBed));
    await expect(naps.getByRole('list', { name: 'Nap stages' }).first()).toContainText(duration(nap.stages.light));
  }
  await expect(naps).toContainText('not scored');

  // The main session keeps its own totals; the naps never fold into them.
  const main = mainSession(page);
  await expect(main).toContainText(duration(mainSessionOf(day).timeInBed));
  await expect(main).toContainText(`${mainSessionOf(day).efficiency}% efficient`);
});

test('the truncated night shows the warning over a shortened cycle', async ({ page }) => {
  await open(page);
  const index = pre.days.findIndex((day) => day.sleep.main?.truncated === true);
  expect(index).toBeGreaterThanOrEqual(0);
  const day = pre.days[index]!;

  let windowEndIndex = LAST;
  while (windowEndIndex - 29 > index) {
    await view(page).getByRole('button', { name: 'Previous 30 days' }).click();
    windowEndIndex -= 30;
  }
  await dot(page, day).click();
  await openTab(page, 'Sleep');
  const main = mainSession(page);
  await expect(main).toContainText(/Stage timeline ends \d{2}:\d{2}\./);
  await expect(main).toContainText(/recorded only part of this night/);
  await expect(main).toContainText(`${mainSessionOf(day).efficiency}% efficient`);
});

test('a strap-off day shows the missing note and never a neighbour’s values', async ({ page }) => {
  await open(page);
  const noData = pre.days.slice(LAST - 59, LAST - 29).find((entry) => entry.readiness.status === 'no_data');
  expect(noData).toBeDefined();
  await view(page).getByRole('button', { name: 'Previous 30 days' }).click();
  await dot(page, noData!).click();
  await openTab(page, 'Sleep');
  await expect(mainSession(page)).toHaveCount(0);
  await expect(sleepView(page).getByText('No sleep recorded for this night.')).toBeVisible();
  await expect(sleepView(page)).toContainText(`no sleep stages for ${short(noData!.date)}`);
});

test('a day without a recorded night shows the missing note and no stage breakdown', async ({ page }) => {
  await open(page);
  await openTab(page, 'Sleep');
  const sleep = sleepView(page);
  await expect(sleep.getByText('No sleep recorded for this night.')).toBeVisible();
  await expect(sleep).toContainText(`no sleep stages for ${short(pre.days[LAST]!.date)}`);
  await expect(sleep.getByRole('region', { name: 'Main session', exact: true })).toHaveCount(0);
  await expect(sleep.getByRole('list', { name: 'Stage breakdown' })).toHaveCount(0);
});

test('workouts and automatic movement are listed apart, each with its own fields', async ({ page }) => {
  await open(page);
  const day = firstDayInLastMonth((entry) => entry.workouts.length > 0);
  const workout = day.workouts[0]!;
  await dot(page, day).click();
  await openTab(page, 'Activity');

  const workouts = workoutsCard(page);
  await expect(workouts.getByRole('listitem')).toHaveCount(day.workouts.length);
  const item = workouts.getByRole('listitem').first();
  await expect(item).toContainText(workout.sport);
  await expect(item).toContainText(`${clock(workout.start)} – ${endClock(workout.start, workout.durationMin)}`);
  await expect(item).toContainText(duration(workout.durationMin));
  await expect(item).toContainText(`${workout.calories.toLocaleString('en-US')} kcal`);
  await expect(item).toContainText(workout.steps.toLocaleString('en-US'));
  await expect(item).toContainText(`Min ${workout.hr.min}`);
  await expect(item).toContainText(`Avg ${workout.hr.avg}`);
  await expect(item).toContainText(`Max ${workout.hr.max}`);
  await expect(item).toContainText('bpm');
  await expect(workouts).toContainText(/not the day.s total burn/);

  const movement = movementCard(page);
  await expect(movement.getByRole('listitem')).toHaveCount(day.movement.length);
  for (const entry of day.movement) {
    await expect(movement).toContainText(entry.kind);
    await expect(movement).toContainText(`${clock(entry.start)} – ${endClock(entry.start, entry.durationMin)}`);
    await expect(movement).toContainText(entry.steps.toLocaleString('en-US'));
    await expect(movement).toContainText(entry.calories.toLocaleString('en-US'));
    await expect(movement).toContainText(String(entry.hr.avg));
  }
  await expect(movement.getByRole('listitem').first()).toContainText('Heart rate');
  await expect(movement.getByRole('listitem').first()).toContainText('bpm');
});

test('a day with no workouts says so while automatic movement still lists', async ({ page }) => {
  await open(page);
  const day = firstDayInLastMonth((entry) => entry.workouts.length === 0 && entry.movement.length > 0);
  await dot(page, day).click();
  await openTab(page, 'Activity');

  const workouts = workoutsCard(page);
  await expect(workouts).toContainText('No workouts recorded on this day.');
  await expect(workouts.getByRole('listitem')).toHaveCount(0);
  const movement = movementCard(page);
  await expect(movement.getByRole('listitem')).toHaveCount(day.movement.length);
  await expect(movement).toContainText(day.movement[0]!.kind);
});

test('chart points show value, unit and date by keyboard on both tabs', async ({ page }) => {
  await open(page);
  await openTab(page, 'Sleep');
  const trend = view(page).getByRole('group', { name: 'Time asleep chart' });
  await trend.locator('svg.recharts-surface').focus();
  await page.keyboard.press('ArrowRight');
  const trendTip = trend.locator('.recharts-tooltip-wrapper');
  await expect(trendTip).toContainText('Asleep');
  await expect(trendTip).toContainText(/min/);
  await expect(trendTip).toContainText(/\d{1,2} [A-Z][a-z]{2}/);

  await openTab(page, 'Activity');
  const chart = view(page).getByRole('group', { name: 'Workout duration chart' });
  await chart.locator('svg.recharts-surface').focus();
  await page.keyboard.press('ArrowRight');
  const tip = chart.locator('.recharts-tooltip-wrapper');
  await expect(tip).toContainText(/min|n\/a/);
  await expect(tip).not.toContainText(/kcal/);
});

test('hypnogram segments are reachable by keyboard and show stage, time and length', async ({ page }) => {
  await open(page);
  const day = pre.days[LAST - 1]!;
  await dot(page, day).click();
  await openTab(page, 'Sleep');
  const main = mainSession(page);

  const segment = main.getByRole('img', { name: /, \d+ minutes$/ }).first();
  await segment.focus();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toContainText(/\d{2}:\d{2} – \d{2}:\d{2}/);
  await expect(tooltip).toContainText(/\d+ min/);
  await expect(tooltip).toContainText(/Deep|REM|Light|Awake/);

  await page.keyboard.press('Tab');
  const next = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  expect(next).toMatch(/, \d+ minutes$/);
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement as Element).strokeWidth);
  expect(Number.parseFloat(ring)).toBeGreaterThanOrEqual(2);
});

test('the tab survives a range and day change, and reload returns to Overview', async ({ page }) => {
  await open(page);
  await openTab(page, 'Sleep');
  await view(page).getByRole('radio', { name: 'Last 7 days' }).click();
  const day = pre.days[LAST - 3]!;
  await dot(page, day).click();
  await expect(view(page).getByRole('tab', { name: 'Sleep' })).toHaveAttribute('aria-selected', 'true');
  await expect(mainSession(page)).toContainText(duration(mainSessionOf(day).timeInBed));
  await expect(view(page).getByText(`Time asleep`).first()).toBeVisible();

  await openTab(page, 'Activity');
  await view(page).getByRole('button', { name: 'Previous 7 days' }).click();
  await expect(view(page).getByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true');
  await expect(view(page).getByText(/Recorded workout minutes a day, 7 days to/)).toBeVisible();

  await page.reload();
  await expect(view(page).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  await expect(view(page).getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
  await expect(dot(page, pre.days[LAST]!)).toHaveAttribute('aria-current', 'date');
});

for (const width of [390, 768, 1280, 1440]) {
  test(`no horizontal overflow on both tabs at ${width}`, async ({ page }) => {
    await open(page, width);
    const check = async (name: 'Sleep' | 'Activity') => {
      const doc = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(doc).toBeLessThanOrEqual(0);
      const frame = await dash(page).evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(frame).toBeLessThanOrEqual(0);
      const panel = await dash(page).getByRole('region', { name, exact: true }).evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(panel).toBeLessThanOrEqual(0);
    };
    await openTab(page, 'Sleep');
    await check('Sleep');
    await openTab(page, 'Activity');
    await check('Activity');
    await view(page).getByRole('radio', { name: 'Last 7 days' }).click();
    await view(page).getByRole('button', { name: 'Previous 7 days' }).click();
    await check('Activity');
    await openTab(page, 'Sleep');
    await check('Sleep');
  });
}
