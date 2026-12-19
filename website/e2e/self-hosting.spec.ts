import { expect, test } from '@playwright/test';
import {
  COMMANDS,
  CONFIGS,
  ENV_VARS,
  GUIDE_SECTIONS,
  TROUBLESHOOTING,
  type CommandBlock,
  type ConfigBlock,
} from '../lib/guide/content';

const GUIDE = '/self-hosting/';
const BLOCKS = new Map<string, CommandBlock | ConfigBlock>(
  [...Object.values(COMMANDS), ...Object.values(CONFIGS)].map((block) => [block.id, block]),
);
const RENDERED_BLOCKS = GUIDE_SECTIONS.flatMap((section) => section.blocks).filter(
  (block) => block.kind === 'command' || block.kind === 'config',
).length;

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('table of contents links every section and anchors survive reload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(GUIDE);

  const toc = page.locator('aside nav[aria-label="On this page"]');
  await expect(toc).toBeVisible();
  const links = toc.getByRole('link');
  await expect(links).toHaveCount(GUIDE_SECTIONS.length);
  expect(await links.evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(
    GUIDE_SECTIONS.map((section) => `#${section.id}`),
  );

  for (const section of GUIDE_SECTIONS) {
    await expect(page.locator(`#${section.id}`)).toHaveCount(1);
  }

  await toc.getByRole('link', { name: 'Pair the strap', exact: true }).click();
  await expect(page).toHaveURL(/#pair-the-strap$/);
  await expect(page.locator('#pair-the-strap')).toBeInViewport();

  await page.reload();
  await expect(page).toHaveURL(/#pair-the-strap$/);
  await expect(page.locator('#pair-the-strap')).toBeInViewport();
});

test('the small-screen contents sheet jumps to a step', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(GUIDE);
  await page.getByRole('button', { name: 'Contents' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('link', { name: 'Database', exact: true }).click();
  await expect(page).toHaveURL(/#database$/);
  await expect(page.locator('#database')).toBeInViewport();
});

test('the navigation App link lands on the Android build step', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'App' }).click();
  await expect(page).toHaveURL(/\/self-hosting\/#android-app$/);
  await expect(page.locator('#android-app')).toBeInViewport();
  await page.reload();
  await expect(page.locator('#android-app')).toBeInViewport();
});

test('every command and config block copies its exact text', async ({ page }) => {
  await page.goto(GUIDE);
  const buttons = page.locator('[data-guide-copy]');
  await expect(buttons).toHaveCount(RENDERED_BLOCKS);

  for (let index = 0; index < (await buttons.count()); index += 1) {
    const button = buttons.nth(index);
    const copyId = await button.getAttribute('data-guide-copy');
    const block = BLOCKS.get(copyId?.split(':')[0] ?? '');
    expect(block, copyId ?? 'missing copy id').toBeTruthy();

    await button.click();
    await expect(button).toHaveAttribute('data-copy-state', 'copied');
    await expect(button.locator('xpath=..').getByRole('status')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(block?.code);
  }
});

test('a denied clipboard reports it and selects the block text', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new DOMException('denied', 'NotAllowedError')),
      },
    });
  });
  await page.goto(GUIDE);

  const button = page.locator('[data-guide-copy]').first();
  await button.click();
  await expect(button).toHaveAttribute('data-copy-state', 'blocked');
  await expect(button.locator('xpath=..').getByRole('status')).toHaveText(
    'Clipboard blocked. Text selected.',
  );
  expect(await page.evaluate(() => window.getSelection()?.toString())).toContain(
    COMMANDS.cloneBackend.code,
  );
});

test('the environment table lists every variable', async ({ page }) => {
  await page.goto(GUIDE);
  const table = page.getByRole('table');
  await expect(table).toBeVisible();
  await expect(table.getByRole('columnheader')).toHaveText(['Variable', 'Purpose', 'Format']);
  for (const variable of ENV_VARS) {
    await expect(table.getByRole('cell', { name: variable.name, exact: true })).toBeVisible();
  }
});

for (const width of [390, 1440]) {
  test(`no horizontal overflow at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(GUIDE);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);

    if (width === 390) {
      const block = page.locator('[id^="code-verify-database"]');
      await expect(block).toBeVisible();
      const scrolls = await block.evaluate(
        (node) => node.scrollWidth > node.clientWidth && node.clientWidth > 0,
      );
      expect(scrolls).toBe(true);
    }
  });
}

test('the guide renders its full text without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(GUIDE);

  await expect(page.getByRole('heading', { name: 'Self-hosting', exact: true })).toBeVisible();
  for (const section of GUIDE_SECTIONS) {
    await expect(page.getByRole('heading', { name: section.title, exact: true })).toBeVisible();
  }
  await expect(
    page.getByText('fvm flutter build apk --profile --dart-define-from-file=config.json', {
      exact: true,
    }),
  ).toBeVisible();
  for (const item of TROUBLESHOOTING) {
    await expect(page.getByText(item.messages[0], { exact: true })).toBeVisible();
  }

  await context.close();
});

test('the guide logs no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(GUIDE);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(200);
  expect(errors).toEqual([]);
});
