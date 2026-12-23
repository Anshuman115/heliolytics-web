import { expect, test } from '@playwright/test';
import { COMMANDS } from '../lib/guide/content';

const NODE_ROLES: Record<string, RegExp> = {
  strap: /raw bytes/i,
  app: /to your server/i,
  api: /sign-in of every request/i,
  db: /raw blobs/i,
  tunnel: /Optional/i,
  dashboard: /not part of the install yet/i,
};

test('draws every edge and reveals each node role on focus and hover', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#architecture');

  const diagram = page.locator('[data-architecture-diagram]');
  await expect(diagram).toBeVisible();
  await expect(page.locator('[data-node]')).toHaveCount(Object.keys(NODE_ROLES).length);

  const edges = page.locator('[data-edge]');
  await expect(edges).toHaveCount(6);
  await expect
    .poll(async () => edges.first().locator('path').first().getAttribute('d'))
    .toMatch(/^M /);
  for (const edge of await edges.all()) {
    await expect(edge.locator('path').first()).toHaveAttribute('d', /^M /);
  }

  await expect(page.locator('[data-node="app"] img')).toHaveAttribute('src', /\/media\/symbol\.[^/]+\.svg$/);
  await expect(page.locator('[data-node="dashboard"] img')).toHaveAttribute('src', /\/media\/symbol\.[^/]+\.svg$/);

  const openTooltip = page.locator('[data-slot="tooltip-content"]:not([data-state="closed"])');
  for (const [id, role] of Object.entries(NODE_ROLES)) {
    const node = page.locator(`[data-node="${id}"]`);
    await expect(node).toHaveAttribute('tabindex', '0');
    await node.focus();
    await expect(openTooltip).toBeVisible();
    await expect(openTooltip).toContainText(role);
  }

  await page.locator('[data-node="db"]').hover();
  await expect(openTooltip).toContainText(/raw blobs/i);

  const rows = await page.locator('[data-node]').evaluateAll((els) =>
    els.map((el) => {
      const box = el.getBoundingClientRect();
      return { id: el.getAttribute('data-node'), y: box.y };
    }),
  );
  const strapY = rows.find((row) => row.id === 'strap')?.y;
  const appY = rows.find((row) => row.id === 'app')?.y;
  expect(strapY).toBeDefined();
  expect(appY).toBeDefined();
  expect(Math.abs((strapY ?? 0) - (appY ?? 0))).toBeLessThan(1);
});

interface NodeBox {
  id: string | null;
  x: number;
  y: number;
  right: number;
}

for (const width of [390, 768, 1280, 1440]) {
  test(`lays out with no horizontal overflow at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#architecture');
    await expect(page.locator('[data-architecture-diagram]')).toBeVisible();

    const readBoxes = (): Promise<NodeBox[]> =>
      page.locator('[data-node]').evaluateAll((els) =>
        els.map((el) => {
          const box = el.getBoundingClientRect();
          return { id: el.getAttribute('data-node'), x: box.x, y: box.y, right: box.right };
        }),
      );

    // Hydration swaps the server-rendered narrow rows for the wide ones and
    // remounts the tiles, so measure only once the final layout has landed.
    await expect
      .poll(async () => {
        const boxes = await readBoxes();
        const yOf = (id: string) => boxes.find((box) => box.id === id)?.y ?? Number.NaN;
        if (width < 1024) {
          return (
            yOf('app') > yOf('strap') &&
            yOf('api') > yOf('app') &&
            Math.abs(yOf('dashboard') - yOf('db')) < 1
          );
        }
        const strapY = yOf('strap');
        return ['app', 'api', 'db'].every((id) => Math.abs(yOf(id) - strapY) < 1);
      })
      .toBe(true);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const boxes = await readBoxes();
    for (const box of boxes) expect(box.right).toBeLessThanOrEqual(width);
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the terminal in its final state and keeps the diagram', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/#self-hosting');

    await expect(page.getByRole('group', { name: 'Self-hosting commands' })).toContainText(
      'The server is running',
      { timeout: 3000 },
    );
    await expect(page.locator('[data-edge]')).toHaveCount(6);
    await expect
      .poll(async () => page.locator('[data-edge] path').first().getAttribute('d'))
      .toMatch(/^M /);
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  });

  test('keeps the typed commands inside a 390 viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#self-hosting');
    await page.locator('#self-hosting').scrollIntoViewIfNeeded();
    await expect(page.getByRole('group', { name: 'Self-hosting commands' })).toContainText(
      'The server is running',
      { timeout: 3000 },
    );

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('copy buttons', () => {
  test.describe('with clipboard permission', () => {
    test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

    test('copies the exact command and confirms it', async ({ page }) => {
      await page.goto('/#self-hosting');
      const snippet = page.locator('[data-command="server"]');
      const command = (await snippet.locator('code').textContent()) ?? '';
      expect(command).toBe(COMMANDS.setup.code);

      await snippet.getByRole('button', { name: /Copy command/ }).click();
      await expect(snippet.getByRole('status')).toHaveText(/copied/i);

      const clipboard = await page.evaluate(() => navigator.clipboard.readText());
      expect(clipboard).toBe(command);
    });
  });

  test('reports a denied copy and selects the command text', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('clipboard permission denied')) },
      });
    });

    await page.goto('/#self-hosting');
    const snippet = page.locator('[data-command="server"]');
    await snippet.getByRole('button', { name: /Copy command/ }).click();

    await expect(snippet.getByRole('status')).toContainText(/denied/i);
    const selected = await page.evaluate(() => window.getSelection()?.toString() ?? '');
    expect(selected).toContain(COMMANDS.setup.code);
  });
});

test('summary links resolve to anchors on the guide', async ({ page }) => {
  await page.goto('/');
  const stepLinks = await page
    .locator('#self-hosting a[href^="/self-hosting"][href*="#"]')
    .evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute('href') ?? ''))]);

  expect(stepLinks.length).toBe(3);
  for (const href of stepLinks) {
    const anchor = href.split('#')[1];
    expect(anchor).toBeTruthy();
    await page.goto(href);
    await expect(page.locator(`#${anchor}`)).toBeVisible();
  }

  await page.goto('/');
  await expect(page.locator('#self-hosting a[href="/self-hosting/"]').first()).toBeVisible();
});
