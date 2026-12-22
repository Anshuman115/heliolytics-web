import type { Page } from '@playwright/test';
import { expect, expectVisibleFocus, test } from './fixtures';

const TAGLINE = 'Health analytics for your Amazfit Helio Strap, on a server you run.';

/** React tags the DOM once it has hydrated; a submit before that does nothing. */
async function openForm(page: Page) {
  await page.goto('/connect/');
  await expect
    .poll(() => page.locator('form').evaluate((form) => Object.keys(form).some((key) => key.startsWith('__reactFiber'))))
    .toBe(true);
}

const url = (page: Page) => page.getByLabel('Server URL');
const password = (page: Page) => page.getByLabel('Password', { exact: true });
const connect = (page: Page) => page.getByRole('button', { name: 'Connect', exact: true });

test('the first screen offers both choices and one click opens the demo', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Heliolytics dashboard');
  await expect(page.getByRole('heading', { level: 1, name: TAGLINE })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Connect your server' })).toHaveAttribute('href', '/connect/');
  await expect(page.getByText('Recovery')).toBeVisible();

  await page.getByRole('link', { name: 'Explore the demo' }).click();
  await expect(page).toHaveURL('/demo/');
  await expect(page).toHaveTitle('Demo · Heliolytics dashboard');
  await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
});

test('the form opens beside the same preview, and Back and the browser Back button return', async ({ page }) => {
  await page.goto('/');
  const preview = page.locator('[inert]');
  await expect(preview.getByText('Recovery')).toBeVisible();
  await preview.evaluate((element) => element.setAttribute('data-kept', ''));

  await page.getByRole('link', { name: 'Connect your server' }).click();
  await expect(page).toHaveURL('/connect/');
  await expect(page).toHaveTitle('Connect · Heliolytics dashboard');
  await expect(url(page)).toBeFocused();
  await expect(preview).toHaveAttribute('data-kept', '');

  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page).toHaveURL('/');
  await expect(preview).toHaveAttribute('data-kept', '');

  await page.getByRole('link', { name: 'Connect your server' }).click();
  await expect(page).toHaveURL('/connect/');
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1, name: TAGLINE })).toBeVisible();
});

test('the form checks each field, announces the problem and sends and saves nothing', async ({ page, context }) => {
  await openForm(page);
  await page.waitForLoadState('networkidle');
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  const problem = (text: string) => page.getByRole('alert').filter({ hasText: text });

  await connect(page).click();
  await expect(problem('Enter your server URL.')).toBeVisible();
  await expect(url(page)).toBeFocused();
  await expect(url(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(url(page)).toHaveAccessibleDescription('Enter your server URL.');

  await url(page).fill('http://health.example.com');
  await expect(problem('Enter your server URL.')).toHaveCount(0);
  await password(page).press('Enter');
  await expect(problem('Use an address that starts with https://.')).toBeVisible();
  await expect(url(page)).toBeFocused();

  await url(page).fill('https://health.example.com');
  await connect(page).click();
  await expect(problem('Enter your password.')).toBeVisible();
  await expect(password(page)).toBeFocused();
  await expect(password(page)).toHaveAttribute('aria-invalid', 'true');

  await password(page).fill('secret');
  await expect(problem('Enter your password.')).toHaveCount(0);
  await connect(page).click();
  await expect(page.getByRole('status').filter({ hasText: 'Connecting is not available yet.' })).toBeVisible();

  expect(requests).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  await expect(page).toHaveURL('/connect/');
});

test('Show and Hide reveal and mask the password, and the guide link leads to the website', async ({ page }) => {
  await openForm(page);
  await password(page).fill('secret');
  await expect(password(page)).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(password(page)).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(password(page)).toHaveAttribute('type', 'password');
  await expect(page.getByRole('link', { name: 'No server yet? Set one up' })).toHaveAttribute(
    'href',
    'https://heliolytics.anshuman115.in/self-hosting/',
  );
});

test('an unknown address shows the 404 page with a way back', async ({ page, problems }) => {
  const response = await page.goto('/nothing-here/');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the start' }).click();
  await expect(page).toHaveURL('/');
  // The browser reports the 404 itself as an error.
  problems.splice(0, problems.length, ...problems.filter((text) => !text.includes('/nothing-here/')));
});

const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const width of [375, 768, 1024, 1600]) {
  test(`no route scrolls sideways at ${width} px`, async ({ page, problems }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/connect/', '/demo/', '/nothing-here/']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      expect(await sidewaysScroll(page), route).toBeLessThanOrEqual(0);
    }
    await page.goto('/demo/');
    for (const name of ['Sleep', 'Activity', 'Vitals']) {
      await page.getByRole('tab', { name }).click();
      await expect(page.getByRole('region', { name })).toBeVisible();
      expect(await sidewaysScroll(page), name).toBeLessThanOrEqual(0);
    }
    problems.splice(0, problems.length, ...problems.filter((text) => !text.includes('/nothing-here/')));
  });
}

test('the keyboard alone goes from the first screen to the demo and through its controls', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expectVisibleFocus(page.getByRole('link', { name: 'Connect your server' }));
  await page.keyboard.press('Tab');
  await expectVisibleFocus(page.getByRole('link', { name: 'Explore the demo' }));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/demo/');
  await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible();

  await page.getByRole('link', { name: 'Connect your server' }).focus();
  await page.keyboard.press('Tab');
  await expectVisibleFocus(page.getByRole('tab', { name: 'Overview' }));
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Sleep' })).toHaveAttribute('aria-selected', 'true');
  await expectVisibleFocus(page.getByRole('tab', { name: 'Sleep' }));
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');

  await page.keyboard.press('Tab');
  await expectVisibleFocus(page.getByRole('radio', { name: 'Last 30 days' }));
  await page.keyboard.press('ArrowLeft');
  await expectVisibleFocus(page.getByRole('radio', { name: 'Last 7 days' }));
  await page.keyboard.press('Space');
  await expect(page.getByRole('radio', { name: 'Last 7 days' })).toBeChecked();

  // On to the day picker's selected dot.
  const selected = page.locator('[aria-current="date"]').first();
  for (let press = 0; press < 40 && !(await selected.evaluate((el) => el === document.activeElement)); press += 1) {
    await page.keyboard.press('Tab');
  }
  await expectVisibleFocus(selected);
  const before = await selected.getAttribute('aria-label');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(selected).not.toHaveAttribute('aria-label', before!);
});
