import { expect, test, type Page } from '@playwright/test';
import { FEATURE_DESCRIPTIONS } from '../components/phone-section/descriptions';

function section(page: Page) {
  return page.locator('#app');
}

function phone(page: Page) {
  return page.getByRole('region', { name: 'Interactive demo of the Heliolytics Android app (sample data)' });
}

function description(page: Page, id: string) {
  const feature = FEATURE_DESCRIPTIONS.find((entry) => entry.id === id);
  if (!feature) throw new Error(`No feature description ${id}`);
  return section(page).getByRole('button', { name: feature.title, exact: true });
}

function highlights(page: Page) {
  return page.locator('[data-phone-highlight]');
}

async function hydrated(page: Page) {
  await expect
    .poll(() => page.locator('[data-phone-screen]').evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber'))))
    .toBe(true);
}

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/');
  await expect(phone(page)).toBeVisible();
  await hydrated(page);
  await section(page).scrollIntoViewIfNeeded();
}

test('hovering and focusing each description drives the phone and its regions', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);

  for (const feature of FEATURE_DESCRIPTIONS) {
    const button = description(page, feature.id);
    await button.scrollIntoViewIfNeeded();
    await button.hover();

    await expect(section(page)).toHaveAttribute('data-phone-feature-screen', feature.screen);
    await expect(button).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => highlights(page).count()).toBeGreaterThan(0);

    const ids = await highlights(page).evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-phone-highlight') ?? ''),
    );
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(feature.regions).toContain(id);
  }

  // Pointer leave removes the guidance and leaves the phone where it was.
  await page.mouse.move(4, 4);
  await expect(highlights(page)).toHaveCount(0);
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'strap');

  // Escape clears the highlight only.
  await description(page, 'recovery').hover();
  await expect(highlights(page).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(highlights(page)).toHaveCount(0);
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'recovery');

  // Keyboard focus does the same as hover.
  for (const feature of FEATURE_DESCRIPTIONS) {
    const button = description(page, feature.id);
    await button.focus();
    await expect(section(page)).toHaveAttribute('data-phone-feature-screen', feature.screen);
    await expect(button).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => highlights(page).count()).toBeGreaterThan(0);
  }
});

test('navigating inside the phone marks the matching description active', async ({ page }) => {
  await open(page);
  await description(page, 'recovery').hover();
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'recovery');

  await phone(page).getByRole('button', { name: 'Back' }).click();
  await phone(page).getByRole('button', { name: 'Trends' }).click();
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'trends');
  await expect(section(page).locator('[data-feature-id="history"]')).toHaveAttribute('aria-current', 'true');
  await expect(section(page).locator('[data-feature-id][aria-current="true"]')).toHaveCount(1);
  await expect(highlights(page)).toHaveCount(0);

  // Today has no mapped description, so none is active.
  await phone(page).getByRole('button', { name: 'Today' }).click();
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'today');
  await expect(section(page).locator('[data-feature-id][aria-current="true"]')).toHaveCount(0);
});

test('a sync started in the phone keeps running while descriptions are hovered', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  await description(page, 'sync').hover();
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'strap');

  await phone(page).getByRole('button', { name: 'Sync now', exact: true }).click();
  const progress = phone(page).getByRole('progressbar', { name: 'Sync progress' });
  await expect(progress).toBeVisible();
  await expect
    .poll(async () => Number(await progress.getAttribute('aria-valuenow') ?? 0))
    .toBeGreaterThan(0);
  const before = Number(await progress.getAttribute('aria-valuenow') ?? 0);

  await description(page, 'sleep').hover();
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'night');
  await page.waitForTimeout(1200);

  await description(page, 'sync').hover();
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'strap');
  const after = Number(await progress.getAttribute('aria-valuenow') ?? 0);
  expect(after).toBeGreaterThan(before);
});

test('reduced motion keeps navigation and the highlight without guidance animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);

  await description(page, 'recovery').hover();
  await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'recovery');
  const ring = highlights(page).first();
  await expect(ring).toBeVisible();
  expect(await ring.evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
});

test('small screens stack a horizontal selector above the phone without overflow', async ({ page }) => {
  for (const width of [390, 768]) {
    await open(page, width);
    const button = description(page, 'recovery');
    await button.scrollIntoViewIfNeeded();

    const itemBox = await button.boundingBox();
    const phoneBox = await phone(page).boundingBox();
    expect(itemBox).not.toBeNull();
    expect(phoneBox).not.toBeNull();
    expect(itemBox!.y).toBeLessThan(phoneBox!.y);

    const list = section(page).locator('[role="list"]');
    expect(await list.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    await button.click();
    await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'recovery');
    await expect.poll(() => highlights(page).count()).toBeGreaterThan(0);

    // One tap opens one screen, so a single Back returns to Today.
    await phone(page).getByRole('button', { name: 'Back' }).click();
    await expect(section(page)).toHaveAttribute('data-phone-feature-screen', 'today');
  }
});

test('no horizontal overflow at every supported width', async ({ page }) => {
  for (const width of [390, 768, 1280, 1440]) {
    await open(page, width);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `width ${width}`).toBeLessThanOrEqual(0);
  }
});
