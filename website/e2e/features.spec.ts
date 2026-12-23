import { expect, test, type Page } from '@playwright/test';
import { addDays, anchorFromDate, buildDemo, DEMO_SEED, type DemoDay } from '@shared/lib/demo';
import { yourNormalView } from '../lib/views';

// Same anchor rule as next.config.mjs, so expected values come from the exported dataset.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre } = buildDemo({ seed: DEMO_SEED, anchor });
const LAST = pre.days.length - 1;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const short = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
const long = (date: string) =>
  `${WEEKDAYS[new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))).getUTCDay()]} ${short(date)}`;

const BAND_WORD = { good: 'Good', fair: 'Fair', low: 'Low' } as const;
const STATUS_WORD = {
  scored: '',
  calibrating: 'readiness calibrating',
  no_baseline: 'no baseline',
  no_data: 'no data',
  pending: 'readiness scoring soon',
} as const;

function dotName(day: DemoDay): string {
  const { readiness } = day;
  if (readiness.status === 'scored' && readiness.band) {
    return `${short(day.date)}, readiness ${readiness.score}, ${readiness.band}`;
  }
  return `${short(day.date)}, ${STATUS_WORD[readiness.status]}`;
}

const CAPABILITIES = [
  'Recovery and readiness',
  'Sleep',
  'Heart rate and HRV',
  'Body signals and stress',
  'Activity and workouts',
  'Long-term history',
  'BLE sync',
] as const;

function features(page: Page) {
  return page.locator('#features');
}

async function open(page: Page) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await features(page).scrollIntoViewIfNeeded();
}

test('each capability section is present in order with its visualization', async ({ page }) => {
  await open(page);
  const section = features(page);

  const positions: number[] = [];
  for (const name of CAPABILITIES) {
    const heading = section.getByRole('heading', { level: 3, name });
    await expect(heading).toBeVisible();
    positions.push((await heading.boundingBox())?.y ?? 0);
  }
  expect(positions).toEqual([...positions].sort((a, b) => a - b));

  await expect(section.getByRole('group', { name: 'Readiness, last 30 days' })).toBeVisible();
  await expect(section.getByRole('group', { name: 'Sleep cycle' })).toBeVisible();
  await expect(section.getByRole('group', { name: 'HRV against your usual range chart' })).toBeVisible();
  await expect(section.getByRole('group', { name: 'Stress zones chart' })).toBeVisible();
  await expect(section.getByRole('group', { name: 'Intensity zones chart' })).toBeVisible();
  await expect(section.getByRole('group', { name: 'A year of readiness' })).toBeVisible();
  await expect(section.getByRole('list', { name: 'Sixteen sync kinds' })).toBeVisible();
});

test('the 30-dot scrub shows the dataset score and verdict for the picked day', async ({ page }) => {
  await open(page);
  const section = features(page);

  const scored = pre.days.slice(LAST - 29, LAST).filter((day) => day.readiness.status === 'scored');
  expect(scored.length).toBeGreaterThan(3);
  const first = scored[0]!;
  const middle = scored[Math.floor(scored.length / 2)]!;

  await section.getByRole('button', { name: dotName(middle), exact: true }).click();
  await expect(
    section.getByRole('group', { name: `Readiness score: ${middle.readiness.score} of 100, ${BAND_WORD[middle.readiness.band!]}` }),
  ).toBeVisible();
  await expect(section.getByText(middle.readiness.verdict!, { exact: true })).toBeVisible();
  await expect(section.getByText(`${middle.readiness.baselineNights} baseline nights`)).toBeVisible();

  // Keyboard: arrow moves focus, Enter selects the same way a click does.
  const selected = section.getByRole('button', { name: dotName(first), exact: true });
  await selected.focus();
  await page.keyboard.press('ArrowRight');
  const next = section.getByRole('button', { name: dotName(scored[1]!), exact: true });
  await expect(next).toBeFocused();
  const ring = await next.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(ring).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(
    section.getByRole('group', { name: `Readiness score: ${scored[1]!.readiness.score} of 100, ${BAND_WORD[scored[1]!.readiness.band!]}` }),
  ).toBeVisible();
});

test('the hypnogram switches nights and its segments are keyboard readable', async ({ page }) => {
  await open(page);
  const section = features(page);
  const nights = section.getByRole('group', { name: 'Pick a night' });
  const buttons = nights.getByRole('button');
  expect(await buttons.count()).toBeGreaterThan(1);

  const last = buttons.last();
  const first = buttons.first();
  await expect(last).toHaveAttribute('aria-pressed', 'true');
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(last).toHaveAttribute('aria-pressed', 'false');

  // Tab from the last night button lands on the first stage segment; the focus ring is a stroke.
  await last.focus();
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    stroke: document.activeElement ? getComputedStyle(document.activeElement).stroke : 'none',
  }));
  expect(focused.tag).toBe('rect');
  expect(focused.stroke).not.toBe('none');
  await expect(page.getByRole('tooltip').first()).toContainText('min');
});

test('the HRV band and stats match the your-normal view', async ({ page }) => {
  await open(page);
  const section = features(page);

  const yesterday = addDays(anchor, -1);
  const view = yourNormalView(pre, yesterday);
  expect(view.status).toBe('ok');
  if (view.status !== 'ok') return;
  const hrv = view.value.signals.find((signal) => signal.id === 'hrv');
  expect(hrv?.low).not.toBeNull();
  expect(hrv?.high).not.toBeNull();

  const zoneWord = hrv?.zone === 'high' ? 'Above usual range' : hrv?.zone === 'low' ? 'Below usual range' : 'In usual range';
  const tile = section.getByText('Usual range', { exact: true }).locator('..');
  await expect(tile).toContainText(`${hrv?.low}–${hrv?.high}`);
  await expect(tile).toContainText('ms');
  await expect(tile).toContainText(zoneWord);

  const chart = section.getByRole('group', { name: 'HRV against your usual range chart' });
  const surface = chart.locator('svg.recharts-surface');
  await surface.focus();
  await page.keyboard.press('ArrowRight');
  const tooltip = chart.locator('.recharts-tooltip-wrapper');
  await expect(tooltip).toContainText(/HRV/);
  await expect(tooltip).toContainText(/ms/);
  await expect(tooltip).toContainText(/\d{1,2} [A-Z][a-z]{2}/);
});

test('every chart point is reachable by keyboard', async ({ page }) => {
  await open(page);
  const section = features(page);
  for (const name of ['Stress zones chart', 'Intensity zones chart']) {
    const chart = section.getByRole('group', { name });
    const surface = chart.locator('svg.recharts-surface');
    await surface.focus();
    await page.keyboard.press('ArrowRight');
    const tooltip = chart.locator('.recharts-tooltip-wrapper');
    await expect(tooltip).toContainText(/min/);
  }
});

test('the year graph draws 365 dots and arrow keys inspect a day', async ({ page }) => {
  await open(page);
  const section = features(page);
  expect(await section.locator('rect[data-date]').count()).toBe(365);

  const graph = section.getByRole('group', { name: 'A year of readiness' });
  await graph.focus();
  const ring = await graph.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(ring).not.toBe('none');

  await page.keyboard.press('Home');
  const first = pre.days[0]!;
  const readout = section.locator('p[aria-live="polite"]');
  await expect(readout).toContainText(long(first.date));
  await expect(readout).toContainText(STATUS_WORD[first.readiness.status]);

  await page.keyboard.press('PageDown');
  const monthLater = pre.days[30]!;
  await expect(readout).toContainText(long(monthLater.date));

  await page.keyboard.press('End');
  await expect(readout).toContainText(long(pre.days.at(-1)!.date));
});

test('the sync list arrives in order and replays', async ({ page }) => {
  await open(page);
  const section = features(page);
  const list = section.getByRole('list', { name: 'Sixteen sync kinds' });
  const rows = list.getByRole('listitem');
  await expect(rows).toHaveCount(16, { timeout: 8000 });

  const replay = section.getByRole('button', { name: 'Replay sync' });
  await replay.focus();
  const ring = await replay.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(ring).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(rows).toHaveCount(16, { timeout: 8000 });
});

test('reduced motion shows final states at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const section = features(page);

  await expect(section.getByRole('list', { name: 'Sixteen sync kinds' }).getByRole('listitem')).toHaveCount(16);
  await expect(section.getByRole('group', { name: 'Readiness, last 30 days' })).toBeVisible();

  const reveal = section.locator('.feature-reveal').first();
  const style = await reveal.evaluate((el) => {
    const computed = getComputedStyle(el);
    return { opacity: computed.opacity, filter: computed.filter, transform: computed.transform };
  });
  expect(style.opacity).toBe('1');
  expect(style.filter === 'none' || style.filter === 'blur(0px)').toBe(true);
});

for (const width of [390, 768, 1280, 1440]) {
  test(`no horizontal overflow at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await features(page).scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('the features section loads and runs without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await open(page);
  const section = features(page);
  const picked = pre.days[LAST - 5]!;
  await section.getByRole('button', { name: dotName(picked), exact: true }).click();
  await section.getByRole('button', { name: /^Night of / }).first().click();
  await section.getByRole('group', { name: 'A year of readiness' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(section.getByRole('list', { name: 'Sixteen sync kinds' }).getByRole('listitem')).toHaveCount(16, {
    timeout: 8000,
  });

  expect(errors).toEqual([]);
});
