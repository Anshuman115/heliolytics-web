import { expect, test, type Locator, type Page } from '@playwright/test';
import { anchorFromDate, buildDemo, DEMO_SEED } from '@shared/lib/demo';
import { tokens } from '@shared/lib/theme/tokens';
import { SCREENS } from '../components/phone/screen-registry';

// Same anchor rule as next.config.mjs, so the expected values come from the dataset the build exported.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre } = buildDemo({ seed: DEMO_SEED, anchor });
const LAST = pre.days.length - 1;
const LATEST = pre.days[LAST]!;

/** The detail screens, which carry the detail frame's marker. */
const DETAIL_IDS: Record<string, true> = {
  day: true,
  night: true,
  'sleep-score': true,
  recovery: true,
  body: true,
  stress: true,
  hrv: true,
  workout: true,
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function short(date: string): string {
  return `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
}

function long(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return `${WEEKDAYS[weekday]} ${short(date)}`;
}

function dotName(index: number): string {
  const day = pre.days[index]!;
  const { readiness } = day;
  if (readiness.status === 'scored' && readiness.band) {
    return `${short(day.date)}, readiness ${readiness.score}, ${readiness.band}`;
  }
  const words: Record<string, string> = {
    calibrating: 'readiness calibrating',
    no_baseline: 'no baseline',
    no_data: 'no data',
    pending: 'readiness scoring soon',
  };
  return `${short(day.date)}, ${words[readiness.status] ?? 'no data'}`;
}

function phone(page: Page): Locator {
  return page.getByRole('region', { name: 'Interactive demo of the Heliolytics Android app (sample data)' });
}

function screen(page: Page): Locator {
  return page.locator('[data-phone-screen]');
}

function header(page: Page): Locator {
  return phone(page).locator('header').first();
}

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/');
  await expect(phone(page)).toBeVisible();
  // The replica hydrates from its own chunk; React tags the DOM once it has.
  await expect.poll(() => screen(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber')))).toBe(true);
  await phone(page).scrollIntoViewIfNeeded();
}

async function stepTo(page: Page, date: string) {
  const index = pre.days.findIndex((day) => day.date === date);
  if (index < 0) throw new Error(`No day ${date} in the dataset`);
  const previous = phone(page).getByRole('button', { name: 'Previous day' });
  for (let i = LAST - index; i > 0; i -= 1) {
    await previous.click();
    if ((await header(page).innerText()).includes(long(date))) break;
  }
  await expect(header(page)).toContainText(long(date));
}

test('opens on Today for the latest day, connected and pre-sync', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);

  await expect(header(page)).toContainText(long(LATEST.date));
  await expect(phone(page).getByRole('button', { name: 'Next day' })).toBeDisabled();
  await expect(phone(page).getByRole('button', { name: 'Previous day' })).toBeEnabled();
  await expect(phone(page).getByText('Today', { exact: true })).toBeVisible();
  await expect(phone(page).getByText('Connected', { exact: false })).toBeVisible();
  await expect(phone(page).getByRole('group', { name: 'Readiness over the last 30 days' })).toBeVisible();
  await expect(screen(page).locator('[aria-current="date"]')).toHaveAttribute('aria-label', dotName(LAST));
  if (LATEST.readiness.status === 'pending') {
    await expect(phone(page).getByText('Scoring soon')).toBeVisible();
  }
  await expect(phone(page).getByText(/setup|pair your strap|get started/i)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('tabs switch and back returns to Today', async ({ page }) => {
  await open(page);
  const nav = phone(page).getByRole('navigation', { name: 'Phone tabs' });

  await nav.getByRole('button', { name: 'Trends' }).click();
  await expect(header(page)).toContainText('Trends');

  await phone(page).getByRole('button', { name: 'Back' }).click();
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();

  await nav.getByRole('button', { name: 'You' }).click();
  await expect(phone(page).getByText('Your profile', { exact: true })).toBeVisible();
  await phone(page).getByRole('button', { name: 'Back' }).click();
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();

  // Choosing the tab already open returns to its root.
  await nav.getByRole('button', { name: 'Trends' }).click();
  await phone(page).getByRole('button', { name: 'Back' }).click();
  await nav.getByRole('button', { name: 'Today' }).click();
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
});

test('a dot opens the Day screen and back returns to Today', async ({ page }) => {
  await open(page);
  await screen(page).getByRole('button', { name: dotName(LAST), exact: true }).click();
  await expect(phone(page).getByText('Training load', { exact: false })).toBeVisible();
  await expect(phone(page).getByText('Weekly load', { exact: false })).toBeVisible();
  await phone(page).getByRole('button', { name: 'Back' }).click();
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
});

test('the header changes days by pointer and keyboard and stops at the latest day', async ({ page }) => {
  await open(page);
  const previous = pre.days[LAST - 1]!;

  await phone(page).getByRole('button', { name: 'Previous day' }).click();
  await expect(header(page)).toContainText(long(previous.date));
  await expect(screen(page).locator('[aria-current="date"]')).toHaveAttribute('aria-label', dotName(LAST - 1));

  await phone(page).getByRole('button', { name: 'Next day' }).focus();
  await page.keyboard.press('Enter');
  await expect(header(page)).toContainText(long(LATEST.date));
  await expect(phone(page).getByRole('button', { name: 'Next day' })).toBeDisabled();
});

test('the calendar opens inside the phone and changes the day by keyboard', async ({ page }) => {
  await open(page);
  const trigger = phone(page).getByRole('button', { name: 'Choose a day from the calendar' });

  await trigger.click();
  const dialog = phone(page).getByRole('dialog');
  await expect(dialog).toBeVisible();

  // The sheet is portaled into the phone screen, not over the page.
  expect(await dialog.evaluate((el) => !!el.closest('[data-phone-screen]'))).toBe(true);

  const selected = dialog.locator('[data-selected-single="true"]');
  await selected.focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(header(page)).toContainText(long(pre.days[LAST - 1]!.date));

  // A long press on a dot opens the same sheet; Escape closes it back to Today.
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  const dots = screen(page).getByRole('group', { name: 'Readiness over the last 30 days' }).getByRole('button');
  await dots.last().hover();
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('an Easy or Rest day turns the phone orange and a Push or Train day turns it back', async ({ page }) => {
  await open(page);

  const offIndex = pre.days.findLastIndex(
    (day, index) => index > LAST - 30 && (day.readiness.verdict === 'Easy' || day.readiness.verdict === 'Rest'),
  );
  const onIndex = pre.days.findLastIndex(
    (day, index) => index <= offIndex && index > LAST - 30 && (day.readiness.verdict === 'Push' || day.readiness.verdict === 'Train'),
  );
  expect(offIndex).toBeGreaterThan(-1);
  expect(onIndex).toBeGreaterThan(-1);

  await stepTo(page, pre.days[offIndex]!.date);
  await expect
    .poll(() => screen(page).evaluate((el) => getComputedStyle(el).getPropertyValue('--ac').trim().toLowerCase()))
    .toBe(tokens.colors.off.ac.toLowerCase());
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--ac').trim().toLowerCase()))
    .toBe(tokens.colors.on.ac.toLowerCase());

  await stepTo(page, pre.days[onIndex]!.date);
  await expect
    .poll(() => screen(page).evaluate((el) => getComputedStyle(el).getPropertyValue('--ac').trim().toLowerCase()))
    .toBe(tokens.colors.on.ac.toLowerCase());
});

test('a strap-off day shows empty dots and missing values', async ({ page }) => {
  await open(page);
  const offIndex = pre.days.findLastIndex((day) => day.steps === null);
  expect(offIndex).toBeGreaterThan(-1);
  await stepTo(page, pre.days[offIndex]!.date);

  await expect(screen(page).locator('[aria-current="date"]')).toHaveAttribute('aria-label', dotName(offIndex));
  await expect(phone(page).getByText('Not worn')).toBeVisible();
  await expect(phone(page).getByText('No readings')).toBeVisible();
  await expect(screen(page).getByText('—').first()).toBeVisible();
});

test('every registry id opens without throwing', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const entry of SCREENS) {
    // The query makes every iteration a fresh document: a hash-only change is
    // same-document, and a reload issued right after one can still load the
    // previous screen's URL.
    await page.goto(`/?screen=${encodeURIComponent(entry.id)}#phone=${entry.id}`);
    await page.reload();
    await expect(phone(page)).toBeVisible();
    if (entry.id === 'today') {
      await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
    } else if (DETAIL_IDS[entry.id]) {
      await expect(phone(page).locator('[data-phone-detail]').last()).toBeVisible();
    } else {
      // Screen copy sometimes differs from the registry title, so the bar proves the screen drew.
      await expect(phone(page).locator('[data-phone-screen] header').first()).toBeVisible();
    }
    await expect(phone(page).getByText('Screen in progress')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('reload returns to Today with pre-sync data', async ({ page }) => {
  await open(page);
  await phone(page).getByRole('button', { name: 'Previous day' }).click();
  await page.reload();
  await expect(phone(page)).toBeVisible();
  await expect(header(page)).toContainText(long(LATEST.date));
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
  if (LATEST.readiness.status === 'pending') {
    await expect(phone(page).getByText('Scoring soon')).toBeVisible();
  }
});

for (const width of [390, 768, 1280, 1440]) {
  test(`no horizontal overflow at ${width}`, async ({ page }) => {
    await open(page, width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await expect
      .poll(() => screen(page).evaluate((el) => el.scrollWidth <= el.clientWidth))
      .toBe(true);

    // The full stack and the calendar also fit.
    await phone(page).getByRole('button', { name: 'Choose a day from the calendar' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
}
