import { expect, test, type Locator, type Page } from '@playwright/test';
import { SYNC_KINDS, anchorFromDate, buildDemo, DEMO_SEED, type DemoDay } from '../lib/demo';

// Same anchor rule as next.config.mjs, so expected values come from the dataset the build exported.
const anchor = process.env.DEMO_ANCHOR ?? anchorFromDate(new Date());
const { pre, post } = buildDemo({ seed: DEMO_SEED, anchor });
const LAST = post.days.length - 1;
const LATEST = post.days[LAST]!;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
const count = (value: number) => value.toLocaleString('en-US');

function dotLabel(day: DemoDay): string {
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

function duration(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

function phone(page: Page): Locator {
  return page.getByRole('region', { name: 'Interactive demo of the Heliolytics Android app (sample data)' });
}

function screen(page: Page): Locator {
  return page.locator('[data-phone-screen]');
}

function dashboard(page: Page): Locator {
  return page.getByRole('region', { name: 'Interactive demo dashboard (sample data)' });
}

type Sample = { status: string; pct: number | null };

async function open(page: Page, hash = '#phone=strap') {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`/${hash}`);
  await expect(phone(page)).toBeVisible();
  await expect(screen(page)).toHaveCount(1);
  // The replica hydrates from its own chunk; React tags the DOM once it has.
  await expect
    .poll(() => screen(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber'))), { timeout: 20_000 })
    .toBe(true);
  // The push animates the Today screen out; wait until only the pushed screen is mounted.
  await expect(screen(page).locator('header')).toHaveCount(1);
  await expect(screen(page).locator('header')).toContainText('Strap');
}

/** Record the visible sync status and progress value on every change, for stage-order checks. */
async function watchSync(page: Page): Promise<void> {
  await page.evaluate(() => {
    const root = document.querySelector('[data-phone-screen]');
    const log: { status: string; pct: number | null }[] = [];
    const store = window as unknown as { __syncLog: typeof log; __stopSyncLog: () => void };
    store.__syncLog = log;
    const timer = window.setInterval(() => {
      const status = root?.querySelector('[data-sync-status]')?.textContent?.trim() ?? '';
      const bar = root?.querySelector('[role="progressbar"]');
      const pct = bar ? Number(bar.getAttribute('aria-valuenow')) : null;
      const last = log.at(-1);
      if (!last || last.status !== status || last.pct !== pct) log.push({ status, pct });
    }, 25);
    store.__stopSyncLog = () => window.clearInterval(timer);
  });
}

async function readSyncLog(page: Page): Promise<Sample[]> {
  return page.evaluate((): Sample[] => {
    const store = window as unknown as { __syncLog: Sample[]; __stopSyncLog: () => void };
    store.__stopSyncLog();
    return store.__syncLog;
  });
}

const progressBar = (page: Page) => screen(page).getByRole('progressbar', { name: 'Sync progress' });

async function syncNow(page: Page) {
  await screen(page).getByRole('button', { name: 'Sync now', exact: true }).click();
}

test('J5 runs the stages in order, lands the post-sync morning and finds nothing new on a second run', async ({ page }) => {
  await open(page);
  await expect(screen(page).getByText('Synced 9h ago')).toBeVisible();
  await expect(screen(page).getByText('Connected', { exact: true })).toBeVisible();

  await watchSync(page);
  await syncNow(page);
  await expect(progressBar(page)).toBeVisible();
  await expect(page.locator('[data-sync-beam]')).toHaveCount(1);
  await expect(screen(page).getByText('Upload complete')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-sync-beam]')).toHaveCount(0);
  const samples = await readSyncLog(page);

  // Every stage appears, and once the sixteen kinds are named in order.
  const first = (status: string) => samples.findIndex((sample) => sample.status === status);
  expect(first('Connecting')).toBeGreaterThanOrEqual(0);
  expect(first('Checking your key')).toBeGreaterThan(first('Connecting'));
  for (const kind of SYNC_KINDS) {
    expect(first(`Syncing ${kind.label.toLowerCase()}`), kind.label).toBeGreaterThanOrEqual(0);
  }
  expect(first('Syncing activity')).toBeGreaterThan(first('Checking your key'));
  expect(first('Syncing other data')).toBeGreaterThan(first('Syncing activity'));
  expect(first('Uploading')).toBeGreaterThan(first('Syncing other data'));
  expect(first('Synced just now')).toBeGreaterThan(first('Uploading'));

  // The percentage is monotonic and reaches 100.
  const percentages = samples.map((sample) => sample.pct).filter((value): value is number => value !== null);
  expect(percentages.length).toBeGreaterThan(5);
  expect(percentages.every((value, index) => index === 0 || value >= percentages[index - 1]!)).toBe(true);
  expect(percentages.at(-1)).toBe(100);

  await expect(screen(page).getByText('Synced just now').first()).toBeVisible();

  // The dashboard replica reads the new dataset: new last ingest, data through and stream count.
  await expect(
    dashboard(page).getByText(`Last ingest ${short(post.coverage.lastIngest.slice(0, 10))}, ${post.coverage.lastIngest.slice(11, 16)} IST`),
  ).toBeVisible();
  await expect(dashboard(page).getByText(`Data through ${short(post.coverage.dataThrough)}`)).toBeVisible();
  await expect(dashboard(page).getByText(`${post.coverage.streams} data streams`)).toBeVisible();

  // The phone now shows today's readiness and the latest night.
  await screen(page).getByRole('button', { name: 'Back' }).click();
  await expect(screen(page).locator('[aria-current="date"]')).toHaveAttribute('aria-label', dotLabel(LATEST));
  const main = LATEST.sleep.main!;
  const asleep = main.stages.deep + main.stages.light + main.stages.rem;
  const sleepButton = phone(page).getByRole('button', { name: new RegExp(`^Sleep: ${duration(asleep)}`) });
  await expect(sleepButton).toBeVisible();
  await expect(phone(page).getByText('Scoring soon')).toHaveCount(0);

  // The Night screen shows the night the sync just landed.
  await sleepButton.click();
  await expect(screen(page).getByRole('heading', { name: 'Night' })).toBeVisible();
  await expect(screen(page).getByText(`${main.efficiency}% efficient`, { exact: false })).toBeVisible();
  await expect(screen(page).getByRole('group', { name: 'Sleep cycle' })).toBeVisible();
  await screen(page).getByRole('button', { name: 'Back' }).click();
  await expect(phone(page).getByRole('button', { name: /^Sleep:/ })).toBeVisible();

  // A second sync connects and finds nothing new.
  await phone(page).getByRole('button', { name: /^Strap battery/ }).click();
  await syncNow(page);
  await expect(screen(page).getByText('Nothing new to sync').first()).toBeVisible({ timeout: 10_000 });
  await expect(screen(page).getByText('Synced just now').first()).toBeVisible({ timeout: 10_000 });
  expect(pre.coverage.streams).not.toBe(post.coverage.streams);
});

test('Sync details lists the sixteen kinds in order and completes them', async ({ page }) => {
  await open(page);
  await syncNow(page);
  await screen(page).getByRole('button', { name: 'Details', exact: true }).click();
  await expect(screen(page).locator('header', { hasText: 'Sync details' })).toBeVisible();

  const rows = screen(page).getByRole('list', { name: 'The sixteen sync kinds' }).getByRole('listitem');
  await expect(rows).toHaveCount(SYNC_KINDS.length);

  // Rows keep the app's kind order.
  const joined = (await rows.allInnerTexts()).join('\n');
  let cursor = -1;
  for (const kind of SYNC_KINDS) {
    const at = joined.indexOf(kind.label, cursor + 1);
    expect(at, kind.label).toBeGreaterThan(cursor);
    cursor = at;
  }

  // While a kind is pulling, every earlier row is done with its fixed row count.
  await expect
    .poll(async () => (await rows.allInnerTexts()).findIndex((row) => row.includes('Pulling')), { timeout: 10_000 })
    .toBeGreaterThan(0);
  const during = await rows.allInnerTexts();
  const pullingAt = during.findIndex((row) => row.includes('Pulling'));
  expect(pullingAt).toBeGreaterThan(0);
  for (let index = 0; index < pullingAt; index += 1) {
    expect(during[index]).toContain(count(SYNC_KINDS[index]!.rows));
  }

  await expect(screen(page).getByText('Upload complete')).toBeVisible({ timeout: 20_000 });
  const after = await rows.allInnerTexts();
  for (const [index, kind] of SYNC_KINDS.entries()) {
    expect(after[index], kind.label).toContain(count(kind.rows));
  }
  await expect(screen(page).getByRole('group', { name: '16 of 16 kinds synced' })).toBeVisible();
});

test('a second press mid-sync does nothing', async ({ page }) => {
  await open(page);
  await syncNow(page);
  const bar = progressBar(page);
  await expect(bar).toBeVisible();
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow')), { timeout: 10_000 }).toBeGreaterThan(8);

  const before = Number(await bar.getAttribute('aria-valuenow'));
  await screen(page).getByRole('button', { name: 'Syncing', exact: true }).click();
  await page.waitForTimeout(150);
  const after = Number(await bar.getAttribute('aria-valuenow'));
  expect(after).toBeGreaterThanOrEqual(before);
  await expect(screen(page).getByText('Connecting', { exact: true })).toHaveCount(0);

  await expect(screen(page).getByText('Upload complete')).toBeVisible({ timeout: 20_000 });
});

test('navigating the phone mid-sync keeps the run going', async ({ page }) => {
  await open(page);
  await syncNow(page);
  const bar = progressBar(page);
  await expect(bar).toBeVisible();
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow')), { timeout: 10_000 }).toBeGreaterThan(6);
  const before = Number(await bar.getAttribute('aria-valuenow'));

  await screen(page).getByRole('button', { name: 'Back' }).click();
  await phone(page).getByRole('navigation', { name: 'Phone tabs' }).getByRole('button', { name: 'Trends' }).click();
  await expect(screen(page).getByLabel('Period', { exact: true })).toBeVisible();
  await phone(page).getByRole('navigation', { name: 'Phone tabs' }).getByRole('button', { name: 'Today' }).click();
  await phone(page).getByRole('button', { name: /^Strap battery/ }).click();
  await expect(bar).toBeVisible();
  const after = Number(await bar.getAttribute('aria-valuenow'));
  expect(after).toBeGreaterThan(before);

  await expect(screen(page).getByText('Upload complete')).toBeVisible({ timeout: 20_000 });
});

test('reload restores the pre-sync morning', async ({ page }) => {
  await open(page);
  await syncNow(page);
  await expect(screen(page).getByText('Upload complete')).toBeVisible({ timeout: 20_000 });

  await page.goto('/#phone=strap');
  await page.reload();
  await expect(phone(page)).toBeVisible();
  await expect
    .poll(() => screen(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber'))), { timeout: 20_000 })
    .toBe(true);
  // The reload pushes the Strap screen again; wait until the Today screen has animated out.
  await expect(screen(page).locator('header')).toHaveCount(1);
  await expect(screen(page).locator('header')).toContainText('Strap');
  await expect(screen(page).getByText('Synced 9h ago')).toBeVisible();
  await expect(screen(page).getByText('Synced just now')).toHaveCount(0);
  await expect(progressBar(page)).toHaveCount(0);
});

test('reduced motion still runs every stage, with no beam', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('[data-sync-beam]')).toHaveCount(0);

  // Sample the visible stage and percentage, so no short stage can be missed.
  await watchSync(page);
  await syncNow(page);
  const bar = progressBar(page);
  await expect(bar).toBeVisible();
  await expect(page.locator('[data-sync-beam]')).toHaveCount(0);
  const start = Number(await bar.getAttribute('aria-valuenow'));
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow')), { timeout: 10_000 }).toBeGreaterThan(start);
  await expect(screen(page).getByText('Upload complete')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-sync-beam]')).toHaveCount(0);
  const samples = await readSyncLog(page);
  const first = (status: string) => samples.findIndex((sample) => sample.status === status);
  expect(first('Connecting')).toBeGreaterThanOrEqual(0);
  expect(first('Checking your key')).toBeGreaterThan(first('Connecting'));
  let cursor = first('Checking your key');
  for (const kind of SYNC_KINDS) {
    const at = first(`Syncing ${kind.label.toLowerCase()}`);
    expect(at, kind.label).toBeGreaterThan(cursor);
    cursor = at;
  }
  expect(first('Uploading')).toBeGreaterThan(cursor);
  expect(first('Synced just now')).toBeGreaterThan(first('Uploading'));
  await expect(screen(page).getByText('Synced just now').first()).toBeVisible();
});
