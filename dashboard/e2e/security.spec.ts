import { createHash } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { SERVER, test } from './fake-server';
import { expect } from './fixtures';

declare global {
  interface Window {
    violations: string[];
    injected?: boolean;
  }
}

const OUT = join(import.meta.dirname, '../out');

/** Collects what the policy blocks, on every page this tab loads. */
async function watchPolicy(page: Page) {
  await page.addInitScript(() => {
    window.violations = [];
    document.addEventListener('securitypolicyviolation', (event) => window.violations.push(event.violatedDirective));
  });
}

const violations = (page: Page) => page.evaluate(() => window.violations);

test('every built page carries a policy that allows exactly its own inline scripts', () => {
  const pages = globSync('**/*.html', { cwd: OUT });
  expect(pages).toEqual(expect.arrayContaining(['index.html', '404.html', 'connect/index.html', 'dashboard/index.html']));

  for (const name of pages) {
    const html = readFileSync(join(OUT, name), 'utf8');
    const policy = /<meta charSet="utf-8"\/><meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(html)?.[1];
    const scripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)];
    const hashes = new Set(scripts.map(([, text]) => `'sha256-${createHash('sha256').update(text!).digest('base64')}'`));
    expect(scripts.length, name).toBeGreaterThan(0);
    expect(policy?.split('; '), name).toEqual([
      "default-src 'none'",
      `script-src 'self' ${[...hashes].join(' ')}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self' https:",
      "base-uri 'none'",
      "form-action 'none'",
    ]);
  }
});

test('the host is told to require https and to refuse framing', () => {
  const headers = readFileSync(join(OUT, '_headers'), 'utf8');
  const everywhere = headers.split('\n\n')[0]!.split('\n').map((line) => line.trim());
  expect(everywhere[0]).toBe('/*');
  expect(everywhere).toContain('Strict-Transport-Security: max-age=31536000');
  expect(everywhere).toContain("Content-Security-Policy: frame-ancestors 'none'");
});

test('the pages load and work without breaking their policy', async ({ page, expectedErrors, server }) => {
  await watchPolicy(page);
  for (const route of ['/', '/connect/', '/demo/']) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    expect(await violations(page), route).toEqual([]);
  }
  await page.getByRole('tab', { name: 'Vitals' }).click();
  await expect(page.getByRole('region', { name: 'Vitals' })).toBeVisible();
  expect(await violations(page)).toEqual([]);

  await page.goto('/connect/');
  await page.getByLabel('Server URL').fill(SERVER);
  await page.getByLabel('Password', { exact: true }).fill(server.password);
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await expect(page).toHaveURL('/dashboard/');
  await page.getByRole('button', { name: /^Server / }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  expect(await violations(page)).toEqual([]);

  expectedErrors.push(/nothing-here/);
  await page.goto('/nothing-here/');
  await page.waitForLoadState('networkidle');
  expect(await violations(page)).toEqual([]);
});

test('an injected inline script does not run', async ({ page, expectedErrors }) => {
  expectedErrors.push(/Content Security Policy/);
  await watchPolicy(page);
  await page.route('**/connect/', async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({ response, body: html.replace('</body>', '<script>window.injected = true</script></body>') });
  });
  await page.goto('/connect/');
  await expect.poll(() => violations(page)).toContain('script-src-elem');
  expect(await page.evaluate(() => window.injected)).toBeUndefined();
});
