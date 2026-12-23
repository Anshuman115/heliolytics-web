import { expect, test, type Locator, type Page } from '@playwright/test';
import { anchorFromDate, buildDemo, DEMO_SEED } from '@shared/lib/demo';

// Same anchor rule as next.config.mjs, so the expected values come from the dataset the build exported.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre } = buildDemo({ seed: DEMO_SEED, anchor });
const LAST = pre.days.length - 1;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function short(date: string): string {
  return `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
}

function long(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return `${WEEKDAYS[weekday]} ${short(date)}`;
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

async function openYou(page: Page) {
  await phone(page).getByRole('navigation', { name: 'Phone tabs' }).getByRole('button', { name: 'You' }).click();
  await expect(phone(page).getByRole('button', { name: 'Settings' })).toBeVisible();
}

async function openSettings(page: Page) {
  await openYou(page);
  await phone(page).getByRole('button', { name: 'Settings' }).click();
  await expect(phone(page).getByText('Settings', { exact: true })).toBeVisible();
}

/** Back on the named screen; the previous screen may still be animating out. */
async function back(page: Page, title: string) {
  const bar = phone(page).locator('header').filter({ hasText: title });
  await bar.last().getByRole('button', { name: 'Back' }).click();
}

async function openAppearance(page: Page) {
  await openSettings(page);
  await phone(page).getByRole('button', { name: /^Preferences / }).click();
  await phone(page).getByRole('button', { name: /^Appearance / }).click();
  await expect(phone(page).getByRole('radiogroup', { name: 'Number style' })).toBeVisible();
}

function digits(page: Page, name: string): Locator {
  return screen(page).getByRole('img', { name });
}

/** The last day before the anchor with a score, steps and a number the replica draws. */
const SCORED_INDEX = pre.days.findLastIndex(
  (day, index) =>
    index < LAST &&
    day.readiness.status === 'scored' &&
    day.readiness.score !== null &&
    day.steps !== null,
);
const SCORED = pre.days[SCORED_INDEX]!;
const SCORE = SCORED.readiness.score as number;
const STEPS = Math.round(SCORED.steps as number).toLocaleString('en-US');

test('Dots changes Today numerals to dot digits and Plain restores them', async ({ page }) => {
  await open(page);
  await stepTo(page, SCORED.date);
  await expect(phone(page).getByText(String(SCORE), { exact: true })).toBeVisible();
  await expect(digits(page, `Readiness ${SCORE}`)).toHaveCount(0);

  await openAppearance(page);
  await phone(page).getByRole('radio', { name: 'Dots' }).click();
  await expect(phone(page).getByRole('radio', { name: 'Dots' })).toBeChecked();

  await back(page, 'Appearance');
  await back(page, 'Preferences');
  await back(page, 'Settings');
  await phone(page)
    .getByRole('navigation', { name: 'Phone tabs' })
    .getByRole('button', { name: 'Today' })
    .click();

  await expect(header(page)).toContainText(long(SCORED.date));
  await expect(digits(page, `Readiness ${SCORE}`)).toBeVisible();
  await expect(digits(page, `${STEPS} steps`)).toBeVisible();

  await openAppearance(page);
  await phone(page).getByRole('radio', { name: 'Plain' }).click();
  await expect(digits(page, `Readiness ${SCORE}`)).toHaveCount(0);
});

test('reload resets the number style to Plain', async ({ page }) => {
  await open(page);
  await openAppearance(page);
  await phone(page).getByRole('radio', { name: 'Dots' }).click();
  await expect(phone(page).getByRole('radio', { name: 'Dots' })).toBeChecked();

  await page.reload();
  await expect(phone(page)).toBeVisible();
  await openAppearance(page);
  await expect(phone(page).getByRole('radio', { name: 'Plain' })).toBeChecked();
  await expect(phone(page).getByRole('radio', { name: 'Dots' })).not.toBeChecked();
});

test('disabled controls say why they cannot run', async ({ page }) => {
  await open(page);
  await openSettings(page);
  await phone(page).getByRole('button', { name: /^Preferences / }).click();

  await expect(phone(page).getByRole('radio', { name: 'Imperial' })).toBeDisabled();
  await phone(page).locator('[data-disabled-reason="units"]').focus();
  await expect(
    page.getByRole('tooltip').filter({ hasText: 'Units work in the installed app' }),
  ).toBeVisible();

  await phone(page).getByRole('button', { name: /^Appearance / }).click();
  await expect(phone(page).getByRole('radio', { name: 'Light' })).toBeDisabled();
  await phone(page).locator('[data-disabled-reason="theme"]').focus();
  await expect(
    page.getByRole('tooltip').filter({ hasText: 'Theme works in the installed app' }),
  ).toBeVisible();

  // No control claims a save it did not make.
  await expect(phone(page).getByText('Saved', { exact: true })).toHaveCount(0);
});

test('every settings row opens its screen and Back returns', async ({ page }) => {
  await open(page);
  await openSettings(page);

  const rows = [
    { name: /^Preferences /, title: 'Preferences' },
    { name: /^Heart-rate zones$/, title: 'Heart zones' },
    { name: /^Data Backup runs/, title: 'Backup' },
    { name: /^Data dump /, title: 'Data dump' },
    { name: /^Help /, title: 'Help' },
    { name: /^About /, title: 'About' },
  ];

  for (const row of rows) {
    await phone(page).getByRole('button', { name: row.name }).click();
    await expect(phone(page).getByText(row.title, { exact: true }).first()).toBeVisible();
    await back(page, row.title);
    await expect(phone(page).getByText('Settings', { exact: true })).toBeVisible();
  }
});

test('back walks from Appearance to Settings to You to Today', async ({ page }) => {
  await open(page);
  await openAppearance(page);

  await back(page, 'Appearance');
  await expect(phone(page).getByText('Preferences', { exact: true })).toBeVisible();
  await back(page, 'Preferences');
  await expect(phone(page).getByText('Settings', { exact: true })).toBeVisible();
  await back(page, 'Settings');
  await expect(phone(page).getByRole('button', { name: 'Settings' })).toBeVisible();
  await back(page, 'You');
  await expect(phone(page).getByText('Recovery', { exact: true })).toBeVisible();
});

for (const width of [390, 1440]) {
  test(`settings screens do not overflow at ${width}`, async ({ page }) => {
    await open(page, width);
    const fits = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      await expect
        .poll(() => screen(page).evaluate((el) => el.scrollWidth <= el.clientWidth))
        .toBe(true);
    };

    await openYou(page);
    await fits();
    await phone(page).getByRole('button', { name: 'Settings' }).click();
    await fits();
    await phone(page).getByRole('button', { name: /^Preferences / }).click();
    await fits();
    await phone(page).getByRole('button', { name: /^Appearance / }).click();
    await fits();
    await back(page, 'Appearance');
    await back(page, 'Preferences');
    await phone(page).getByRole('button', { name: /^Help / }).click();
    await fits();
    await back(page, 'Help');
    await phone(page).getByRole('button', { name: /^About / }).click();
    await fits();
  });
}
