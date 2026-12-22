import { expect, test, type Locator, type Page } from '@playwright/test';
import { anchorFromDate, buildDemo, DEMO_SEED, parseDay, type DemoDay } from '@shared/lib/demo';
import { sleepScoreView } from '../lib/views';
import { clockTime, count, decimal, formatDayLong, formatDayShort } from '@shared/lib/format';
import { dotLabel } from '../components/phone/labels';

// Same anchor rule as next.config.mjs, so the expected values come from the dataset the build exported.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre } = buildDemo({ seed: DEMO_SEED, anchor });
const LAST = pre.days.length - 1;
const LATEST = pre.days[LAST]!;

const MONTH_NAMES = [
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

function phone(page: Page): Locator {
  return page.getByRole('region', { name: 'Interactive demo of the Heliolytics Android app (sample data)' });
}

function screen(page: Page): Locator {
  return page.locator('[data-phone-screen]');
}

function header(page: Page): Locator {
  return phone(page).locator('header').first();
}

/** The topmost detail screen; the exiting one can still be in the DOM for one transition frame. */
function view(page: Page): Locator {
  return page.locator('[data-phone-detail]').last();
}

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/');
  await expect(phone(page)).toBeVisible();
  // The replica hydrates from its own chunk; React tags the DOM once it has.
  await expect
    .poll(() => screen(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber'))))
    .toBe(true);
  await phone(page).scrollIntoViewIfNeeded();
}

async function stepTo(page: Page, date: string) {
  const index = pre.days.findIndex((day) => day.date === date);
  if (index < 0) throw new Error(`No day ${date} in the dataset`);
  const previous = phone(page).getByRole('button', { name: 'Previous day' });
  for (let i = LAST - index; i > 0; i -= 1) {
    await previous.click();
    if ((await header(page).innerText()).includes(formatDayLong(date))) break;
  }
  await expect(header(page)).toContainText(formatDayLong(date));
}

function ordinal(day: number): string {
  const rest = day % 100;
  if (rest >= 11 && rest <= 13) return `${day}th`;
  return `${day}${day % 10 === 1 ? 'st' : day % 10 === 2 ? 'nd' : day % 10 === 3 ? 'rd' : 'th'}`;
}

/** Pick a day on the calendar sheet, stepping months when the day is far back. */
async function pickDate(page: Page, date: string) {
  await phone(page).getByRole('button', { name: 'Choose a day from the calendar' }).click();
  const dialog = phone(page).getByRole('dialog');
  await expect(dialog).toBeVisible();

  const [year, month, day] = parseDay(date);
  const [anchorYear, anchorMonth] = parseDay(anchor);
  const back = (anchorYear - year) * 12 + (anchorMonth - month);
  for (let i = 0; i < back; i += 1) {
    await dialog.getByRole('button', { name: 'Go to the Previous Month' }).click();
  }

  const label = new RegExp(`${MONTH_NAMES[month - 1]} ${ordinal(day)}, ${year}`);
  await dialog.getByRole('button', { name: label }).click();
  await expect(dialog).toBeHidden();
  await expect(header(page)).toContainText(formatDayLong(date));
}

async function openScreen(page: Page, id: string) {
  await page.goto(`/#phone=${id}`);
  await page.reload();
  await expect(phone(page)).toBeVisible();
  await page.waitForTimeout(400);
  await phone(page).scrollIntoViewIfNeeded();
}

function sleepDuration(day: DemoDay): number | null {
  const main = day.sleep.main;
  if (!main) return null;
  return main.stages.deep + main.stages.light + main.stages.rem;
}

function hoursMinutes(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

/** The scored nights in the 30 days before `endIndex`, excluding the day itself. */
function baselineScores(endIndex: number): number[] {
  return pre.days
    .slice(Math.max(0, endIndex - 30), endIndex)
    .flatMap((day) =>
      day.readiness.status === 'scored' && day.readiness.score !== null ? [day.readiness.score] : [],
    );
}

function readinessAverage(endIndex: number): number | null {
  const values = baselineScores(endIndex);
  if (values.length === 0) return null;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

test('the Recovery card opens Recovery for the shown day, with its score, contributors and baseline', async ({ page }) => {
  await open(page);
  const day = pre.days[LAST - 2]!;
  await stepTo(page, day.date);
  await phone(page).getByRole('button', { name: `Open Recovery for ${formatDayShort(day.date)}` }).click();

  const panel = view(page);
  await expect(panel.getByRole('heading', { name: 'Recovery' })).toBeVisible();
  await expect(panel.getByText(String(day.readiness.score), { exact: true }).first()).toBeVisible();
  await expect(panel.getByText(day.readiness.verdict!, { exact: true })).toBeVisible();
  await expect(panel.getByText(day.readiness.dailyRead, { exact: false })).toBeVisible();
  for (const label of ['Contributors', 'HRV', 'HRV balance', 'Resting HR', 'Sleep', 'Skin temp', 'Breathing', 'Load', '30-day baseline', 'Strap']) {
    await expect(panel.getByText(label, { exact: false }).first()).toBeVisible();
  }

  const average = readinessAverage(LAST - 2);
  if (average !== null) await expect(panel.getByText(`${average} avg`, { exact: true })).toBeVisible();
  await expect(panel.getByText('Today', { exact: false }).first()).toBeVisible();
  await expect(panel.getByText(`${baselineScores(LAST - 2).length} nights scored.`, { exact: true })).toBeVisible();

  await panel.getByRole('button', { name: 'Back' }).click();
  await expect(phone(page).getByRole('button', { name: /^Open Recovery for/ })).toBeVisible();
});

test('the Sleep card opens Night and What shaped it opens Sleep score, with back returning each step', async ({ page }) => {
  await open(page);
  const day = pre.days[LAST - 2]!;
  await stepTo(page, day.date);
  await phone(page).getByRole('button', { name: /^Sleep:/ }).click();

  const night = view(page);
  await expect(night.getByRole('heading', { name: 'Night' })).toBeVisible();
  const score = sleepScoreView(pre, day.date);
  expect(score.status).toBe('ok');
  if (score.status !== 'ok') return;
  await expect(night.getByText(String(score.value.score), { exact: true })).toBeVisible();
  await expect(night.getByText('Slept', { exact: false })).toBeVisible();
  const asleep = sleepDuration(day)!;
  await expect(night.getByText(hoursMinutes(asleep), { exact: false }).first()).toBeVisible();
  await expect(night.getByText(`${day.sleep.main!.efficiency}% efficient`, { exact: false })).toBeVisible();
  await expect(night.getByRole('group', { name: 'Sleep cycle' })).toBeVisible();
  for (const stage of ['Deep', 'REM', 'Light', 'Awake']) {
    await expect(night.getByText(stage, { exact: true })).toBeVisible();
  }
  await expect(night.getByText('In bed', { exact: false })).toBeVisible();
  await expect(night.getByText('Naps', { exact: false }).first()).toBeVisible();

  await night.getByRole('button', { name: 'What shaped it' }).click();
  const detail = view(page);
  await expect(detail.getByRole('heading', { name: 'Sleep score' })).toBeVisible();
  await expect(detail.getByText(String(score.value.score), { exact: true })).toBeVisible();
  await expect(detail.getByText('What shaped it', { exact: false })).toBeVisible();
  await expect(detail.getByText('Time asleep', { exact: true })).toBeVisible();
  await expect(detail.getByText('Staying asleep', { exact: true })).toBeVisible();
  await expect(detail.getByText(`${hoursMinutes(asleep)} of 8h 00m`, { exact: false })).toBeVisible();
  await expect(
    detail.getByText(`${day.sleep.main!.stages.wake}m awake after falling asleep`, { exact: false }),
  ).toBeVisible();

  await detail.getByRole('button', { name: 'Back' }).click();
  await expect(view(page).getByRole('heading', { name: 'Night' })).toBeVisible();
  await view(page).getByRole('button', { name: 'Back' }).click();
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
});

test('a no-data day shows each detail screen’s empty state', async ({ page }) => {
  await open(page);
  const index = pre.days.findLastIndex((day) => day.steps === null);
  expect(index).toBeGreaterThan(-1);
  const day = pre.days[index]!;
  await pickDate(page, day.date);

  // The Day screen for the same day, opened from its dot.
  await screen(page).getByRole('button', { name: dotLabel(day, day.date), exact: true }).click();
  const dayPanel = view(page);
  await expect(dayPanel.getByRole('heading', { name: formatDayLong(day.date) })).toBeVisible();
  await expect(dayPanel.getByText('Training load', { exact: false })).toBeVisible();
  await expect(dayPanel.getByText('No activities recorded', { exact: false })).toBeVisible();
  await expect(dayPanel.getByText('No trend data yet.', { exact: false })).toBeVisible();
  await dayPanel.getByRole('button', { name: 'Back' }).click();

  await phone(page).getByRole('button', { name: /^Body:/ }).click();
  const body = view(page);
  await expect(body.getByText('No body data', { exact: false })).toBeVisible();
  await expect(body.getByText(`${formatDayLong(day.date)} has no readings.`, { exact: false })).toBeVisible();
  await body.getByRole('button', { name: 'Back' }).click();

  await phone(page).getByRole('button', { name: /^Stress:/ }).click();
  const stress = view(page);
  await expect(stress.getByText('No stress data', { exact: false })).toBeVisible();
  await expect(stress.getByText(`Nothing recorded on ${formatDayShort(day.date)}.`, { exact: false })).toBeVisible();
  await stress.getByRole('button', { name: 'Back' }).click();

  await phone(page).getByRole('button', { name: /^Sleep:/ }).click();
  const night = view(page);
  await expect(night.getByRole('heading', { name: 'Night' })).toBeVisible();
  await expect(night.getByText('Not worn', { exact: false })).toBeVisible();
  await expect(night.getByText('No sleep recorded this night.', { exact: false })).toBeVisible();
  await night.getByRole('button', { name: 'What shaped it' }).click();
  const score = view(page);
  await expect(score.getByText("Strap wasn't worn", { exact: false })).toBeVisible();
  await expect(score.getByText('No score', { exact: false }).first()).toBeVisible();
  await expect(score.getByText('No night found', { exact: false }).first()).toBeVisible();
  await score.getByRole('button', { name: 'Back' }).click();
  await view(page).getByRole('button', { name: 'Back' }).click();

  await phone(page).getByRole('button', { name: /^Open Recovery for/ }).click();
  const recovery = view(page);
  await expect(recovery.getByText('Nothing stored', { exact: false })).toBeVisible();
  await expect(recovery.getByText('No metrics for this day.', { exact: false })).toBeVisible();
  await expect(recovery.getByText('Sync now', { exact: false })).toBeVisible();
  await recovery.getByRole('button', { name: 'Back' }).click();
  await expect(view(page)).toHaveCount(0);
  await expect(phone(page).getByRole('button', { name: /^Open Recovery for/ })).toBeVisible();
});

test('a calibrating day shows Recovery learning its baseline, without a score', async ({ page }) => {
  await open(page);
  const day = pre.days[3]!;
  expect(day.readiness.status).toBe('calibrating');
  await pickDate(page, day.date);
  await phone(page).getByRole('button', { name: `Open Recovery for ${formatDayShort(day.date)}` }).click();

  const panel = view(page);
  await expect(panel.getByRole('heading', { name: 'Recovery' })).toBeVisible();
  await expect(panel.getByText('Learning', { exact: true })).toBeVisible();
  await expect(panel.getByText('learning you', { exact: false })).toBeVisible();
  await expect(panel.getByText('Baseline', { exact: false }).first()).toBeVisible();
  await expect(panel.getByText(`${day.readiness.baselineNights} of 14`, { exact: false })).toBeVisible();
  await expect(
    panel.getByText(`Calibrating · ${day.readiness.baselineNights} of 14 nights.`, { exact: false }),
  ).toBeVisible();
  await expect(panel.getByText('Raw signals', { exact: false })).toBeVisible();
  await panel.getByRole('button', { name: 'Back' }).click();
});

test('a dot opens Day for its own day, with the dataset values and the strain sheet', async ({ page }) => {
  await open(page);
  const index = LAST - 3;
  const day = pre.days[index]!;
  await screen(page).getByRole('button', { name: dotLabel(day, day.date), exact: true }).click();

  const panel = view(page);
  await expect(panel.getByRole('heading', { name: formatDayLong(day.date) })).toBeVisible();
  await expect(panel.getByText('Training load', { exact: false })).toBeVisible();
  await expect(panel.getByText(decimal(day.trimp, 1), { exact: true })).toBeVisible();
  await expect(panel.getByText('30-day avg', { exact: false })).toBeVisible();
  await expect(panel.getByText(count(day.steps!), { exact: true })).toBeVisible();
  await expect(panel.getByText('Activities', { exact: false }).first()).toBeVisible();
  await expect(panel.getByText('Weekly load', { exact: false })).toBeVisible();

  await panel.getByRole('button', { name: 'What strain counts' }).click();
  const dialog = phone(page).getByRole('dialog');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => !!el.closest('[data-phone-screen]'))).toBe(true);
  await expect(dialog.getByText('Effort, not distance.', { exact: false })).toBeVisible();
  await expect(dialog.getByText('Strain counts heart-rate effort over time.', { exact: false })).toBeVisible();
  await dialog.getByRole('button', { name: 'Got it' }).click();
  await expect(dialog).toBeHidden();

  // The dot's day never moves Today's own day.
  await panel.getByRole('button', { name: 'Back' }).click();
  await expect(header(page)).toContainText(formatDayLong(LATEST.date));
});

test('an activity opens workout detail with its heart-rate line, zones and key stats', async ({ page }) => {
  await open(page);
  const index = pre.days.findLastIndex(
    (day, at) => at > LAST - 30 && day.workouts.length > 0 && day.heartRate !== null,
  );
  expect(index).toBeGreaterThan(-1);
  const day = pre.days[index]!;
  const workout = day.workouts[0]!;
  await stepTo(page, day.date);
  await phone(page)
    .getByRole('button', {
      name: `${workout.sport} at ${clockTime(workout.start)}, ${workout.durationMin} minutes`,
      exact: true,
    })
    .click();

  const panel = view(page);
  await expect(panel.getByRole('heading', { name: 'Workout' })).toBeVisible();
  await expect(panel.getByText(workout.sport, { exact: true })).toBeVisible();
  await expect(panel.getByText('Avg HR', { exact: false }).first()).toBeVisible();
  await expect(panel.getByText(String(workout.hr.avg), { exact: true }).first()).toBeVisible();
  await expect(panel.getByText('Duration', { exact: false }).first()).toBeVisible();
  await expect(panel.getByText(`${workout.durationMin}m`, { exact: true }).first()).toBeVisible();
  await expect(panel.getByRole('group', { name: 'Heart rate chart' })).toBeVisible();
  await expect(panel.getByText('Time in zones', { exact: false })).toBeVisible();
  await expect(panel.getByText('KCAL', { exact: true })).toBeVisible();
  await expect(panel.getByText('PEAK', { exact: true })).toBeVisible();
  await expect(panel.getByText(String(workout.hr.max), { exact: true }).first()).toBeVisible();
  await expect(panel.getByText('STEPS', { exact: true })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Back' })).toBeVisible();
});

test('the HRV week strip moves the night and stops at the latest day', async ({ page }) => {
  await open(page);
  await openScreen(page, 'hrv');

  const panel = view(page);
  await expect(panel.getByRole('heading', { name: 'HRV' })).toBeVisible();
  const strip = panel.getByRole('group', { name: 'HRV week' }).getByRole('button');
  await expect(strip).toHaveCount(7);
  await expect(strip.last()).toContainText(String(Number(LATEST.date.slice(8, 10))));
  await expect(strip.last()).toHaveAttribute('aria-pressed', 'true');

  const yesterday = pre.days[LAST - 1]!;
  expect(yesterday.hrv).not.toBeNull();
  await panel
    .getByRole('group', { name: 'HRV week' })
    .getByRole('button', { name: `${formatDayLong(yesterday.date)}, HRV ${Math.round(yesterday.hrv!)} ms`, exact: true })
    .click();
  await expect(view(page).getByText(String(Math.round(yesterday.hrv!)), { exact: true }).first()).toBeVisible();
  await expect(
    view(page).getByRole('group', { name: 'HRV week' }).getByRole('button', { pressed: true }),
  ).toContainText(String(Number(yesterday.date.slice(8, 10))));
  for (const label of ['Your normal', '7-night avg', 'vs normal', 'Related', 'Resting HR', 'Recovery', 'Sleep']) {
    await expect(view(page).getByText(label, { exact: false }).first()).toBeVisible();
  }

  await view(page).getByRole('button', { name: 'Back' }).click();
  await expect(view(page)).toHaveCount(0);
  await expect(phone(page).getByRole('button', { name: /^Open Recovery for/ })).toBeVisible();
});

test('reload returns to Today', async ({ page }) => {
  await open(page);
  const day = pre.days[LAST - 2]!;
  await stepTo(page, day.date);
  await phone(page).getByRole('button', { name: /^Sleep:/ }).click();
  await expect(view(page).getByRole('heading', { name: 'Night' })).toBeVisible();

  await page.reload();
  await expect(phone(page)).toBeVisible();
  await expect(header(page)).toContainText(formatDayLong(LATEST.date));
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
  await expect(view(page)).toHaveCount(0);
});

for (const width of [390, 1440]) {
  test(`every detail screen fits at ${width}`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 1000 });

    for (const id of ['day', 'night', 'sleep-score', 'recovery', 'body', 'stress', 'hrv', 'workout']) {
      await openScreen(page, id);
      await expect(view(page)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
        true,
      );
      expect(await screen(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await view(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    expect(errors).toEqual([]);
  });
}
