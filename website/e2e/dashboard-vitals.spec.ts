import { expect, test, type Locator, type Page } from '@playwright/test';
import { anchorFromDate, buildDemo, DEMO_SEED, type DemoDay } from '@shared/lib/demo';
import { nightVitalsView } from '../lib/views/day/night-vitals';

// Same anchor rule as next.config.mjs, so expected values come from the exported dataset.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre } = buildDemo({ seed: DEMO_SEED, anchor });
const LAST = pre.days.length - 1;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

const BAND = { good: 'good', fair: 'fair', low: 'low' } as const;

function dotLabel(day: DemoDay): string {
  const { readiness } = day;
  if (readiness.status === 'scored' && readiness.band) return `${short(day.date)}, readiness ${readiness.score}, ${BAND[readiness.band]}`;
  const words = { calibrating: 'readiness calibrating', no_baseline: 'no baseline', no_data: 'no data', pending: 'readiness scoring soon', scored: '' };
  return `${short(day.date)}, ${words[readiness.status]}`;
}

/** The window's days that carry a value for a metric, independent of the UI's own helpers. */
function windowOf(endIndex: number, length: number): DemoDay[] {
  return pre.days.slice(endIndex - length + 1, endIndex + 1);
}

/** The shared night-vitals view, the same one the phone Body screen reads. */
function vitalsOf(day: DemoDay) {
  const result = nightVitalsView(pre, day.date);
  if (result.status !== 'ok') throw new Error(`No night vitals for ${day.date}`);
  return result.value;
}

function deviation(delta: number): string {
  return `${delta >= 0 ? '+' : '-'}${Math.abs(delta).toFixed(1)} °C from normal`;
}

function dash(page: Page): Locator {
  return page.getByRole('region', { name: 'Interactive demo dashboard (sample data)' });
}

const dot = (page: Page, day: DemoDay) => dash(page).getByRole('button', { name: dotLabel(day), exact: true });
const chip = (page: Page, name: string) => dash(page).getByRole('group', { name, exact: true });
const chart = (page: Page, name: string) => dash(page).getByRole('group', { name: `${name} chart` });
const figure = (page: Page, name: string) => chart(page, name).locator('xpath=ancestor::figure[1]');

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/');
  await expect(dash(page)).toBeVisible();
  await expect.poll(() => dash(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber')))).toBe(true);
}

async function openVitals(page: Page) {
  await open(page);
  await dash(page).getByRole('tab', { name: 'Vitals' }).click();
  await expect(dash(page).getByRole('region', { name: 'Vitals' })).toBeVisible();
}

/** The day picker lives on Overview, so a day is chosen there and then Vitals is opened. */
async function selectDay(page: Page, day: DemoDay) {
  await dash(page).getByRole('tab', { name: 'Overview' }).click();
  await dot(page, day).click();
  await expect(dot(page, day)).toHaveAttribute('aria-current', 'date');
  await dash(page).getByRole('tab', { name: 'Vitals' }).click();
  await expect(dash(page).getByRole('region', { name: 'Vitals' })).toBeVisible();
}

test('Vitals chips match the shared night-vitals view for the selected day', async ({ page }) => {
  await open(page);
  const day = pre.days[LAST - 5]!;
  const vitals = vitalsOf(day);
  await selectDay(page, day);

  await expect(chip(page, `Resting heart rate: ${vitals.restingHr} bpm`)).toBeVisible();
  await expect(chip(page, `HRV: ${vitals.hrv} ms`)).toBeVisible();
  await expect(chip(page, `Respiration: ${vitals.respiration} br/min`)).toBeVisible();
  await expect(chip(page, `SpO2: ${vitals.spo2.value} %, ${vitals.spo2.samples} samples`)).toBeVisible();
  await expect(chip(page, `Stress: ${day.stress!.average} of 100`)).toBeVisible();
  await expect(
    chip(page, `Skin temperature: ${vitals.skinTemperature.value} °C, ${deviation(vitals.skinTemperature.deviation!)}`),
  ).toBeVisible();
  await expect(dash(page).getByRole('region', { name: 'Vitals' })).toContainText(short(day.date));
});

test('a day under three SpO2 samples reads missing with its sample count, never 100', async ({ page }) => {
  await open(page);
  const day = windowOf(LAST, 30).find((entry) => entry.spo2.samples < 3 && entry.heartRate !== null)!;
  expect(day.spo2.value).toBeNull();
  await selectDay(page, day);
  const spo2 = chip(page, `SpO2: n/a, ${day.spo2.samples} samples`);
  await expect(spo2).toBeVisible();
  await expect(spo2).toContainText(`${day.spo2.samples} samples, too few to score`);
  await expect(dash(page).getByRole('region', { name: 'Vitals' })).not.toContainText('100 %');
});

test('a strap-off day inside the range stays a gap in every series chart', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  await dash(page).getByRole('button', { name: 'Previous 30 days' }).click();
  await dash(page).getByRole('tab', { name: 'Vitals' }).click();
  const gap = pre.days[319]!;
  expect(gap.heartRate).toBeNull();
  const window = windowOf(LAST - 30, 30);
  const metrics: [string, (day: DemoDay) => number | null][] = [
    ['HRV', (day) => day.hrv],
    ['Stress', (day) => day.stress?.average ?? null],
    ['Respiration', (day) => day.respiration],
    ['SpO2', (day) => day.spo2.value],
  ];
  for (const [name, pick] of metrics) {
    const missing = window.filter((day) => pick(day) === null).map((day) => short(day.date));
    expect(missing).toContain(short(gap.date));
    const summary = figure(page, name).locator('p.sr-only');
    if (missing.length <= 4) await expect(summary).toContainText(`No value on ${missing.join(', ')}`);
    else await expect(summary).toContainText(`${missing.length} days without a value`);
  }

  // The gap day is still a point the chart can name; its tooltip says there is no value.
  const surface = chart(page, 'HRV').locator('svg.recharts-surface');
  const tooltip = chart(page, 'HRV').locator('.recharts-tooltip-wrapper');
  // A pointer left resting over the chart by the earlier clicks would move the active point.
  await page.mouse.move(0, 0);
  await surface.focus();
  let reached = false;
  for (let press = 0; press < 31 && !reached; press += 1) {
    await page.keyboard.press('ArrowRight');
    // Wait for React to commit the new active point before reading the tooltip.
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const text = (await tooltip.textContent()) ?? '';
    if (text.includes(short(gap.date))) {
      expect(text).toContain('n/a');
      reached = true;
    }
  }
  expect(reached).toBe(true);
});

test('the Vitals tab survives a range and day change, and reload returns to Overview', async ({ page }) => {
  test.setTimeout(60_000);
  await openVitals(page);
  await dash(page).getByRole('radio', { name: 'Last 7 days' }).click();
  await expect(dash(page).getByRole('radio', { name: 'Last 7 days' })).toBeChecked();
  const day = pre.days[LAST - 2]!;
  await selectDay(page, day);
  await expect(chip(page, `HRV: ${day.hrv} ms`)).toBeVisible();
  await expect(figure(page, 'HRV')).toContainText(`7 days to ${short(anchor)}`);

  await page.reload();
  await expect(dash(page).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  await expect(dash(page).getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
});

test('heart-rate points are reachable by keyboard and show clock time and bpm', async ({ page }) => {
  await open(page);
  await selectDay(page, pre.days[LAST - 3]!);
  const heart = chart(page, 'Heart rate');
  await expect(heart).toBeVisible();
  await heart.locator('svg.recharts-surface').focus();
  await page.keyboard.press('ArrowRight');
  const tooltip = heart.locator('.recharts-tooltip-wrapper');
  await expect(tooltip).toContainText(/\d{2}:\d{2}/);
  await expect(tooltip).toContainText(/\d+ bpm/);
});

for (const width of [390, 768, 1280, 1440]) {
  test(`Vitals has no horizontal overflow at ${width}`, async ({ page }) => {
    test.setTimeout(60_000);
    await open(page, width);
    const check = async () => {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      const inner = await dash(page).evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(inner).toBeLessThanOrEqual(0);
    };
    await check();
    await dash(page).getByRole('button', { name: 'Previous 30 days' }).click();
    await dash(page).getByRole('tab', { name: 'Vitals' }).click();
    await check();
    await dash(page).getByRole('tab', { name: 'Overview' }).click();
    await dot(page, pre.days[LAST - 34]!).click();
    await check();
    await dash(page).getByRole('tab', { name: 'Vitals' }).click();
    await check();
  });
}
