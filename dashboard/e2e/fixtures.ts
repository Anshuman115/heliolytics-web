import { expect, test as base, type Locator } from '@playwright/test';

/** The host of the fake server in `fake-server.ts`, its subdomains included. */
export const FAKE_HOST = 'health.example.com';

/**
 * Every test also fails on a console error or a request to another origin, in any
 * of its pages. A test that causes an error on purpose adds it to `expectedErrors`.
 */
export const test = base.extend<{ expectedErrors: RegExp[]; problems: string[] }>({
  // Not named `use`, which the React hooks lint rule takes for a hook.
  expectedErrors: async ({}, provide) => provide([]),
  problems: [
    async ({ context, baseURL, expectedErrors }, use) => {
      const problems: string[] = [];
      context.on('console', (message) => {
        if (message.type() === 'error') problems.push(`${message.text()} ${message.location().url}`);
      });
      context.on('weberror', (error) => problems.push(error.error().message));
      context.on('request', (request) => {
        const url = new URL(request.url());
        const fake = url.protocol === 'https:' && (url.hostname === FAKE_HOST || url.hostname.endsWith(`.${FAKE_HOST}`));
        if (url.protocol.startsWith('http') && url.origin !== baseURL && !fake) problems.push(`outside request: ${url.href}`);
      });
      await use(problems);
      expect(problems.filter((text) => !expectedErrors.some((pattern) => pattern.test(text)))).toEqual([]);
    },
    { auto: true },
  ],
});

/** A focus ring is either a box shadow with a spread or an outline. */
export async function expectVisibleFocus(target: Locator) {
  await expect(target).toBeFocused();
  await expect
    .poll(() =>
      target.evaluate((element) => {
        const style = getComputedStyle(element);
        return /0px 0px 0px [1-9]/.test(style.boxShadow) || (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0);
      }),
    )
    .toBe(true);
}

export { expect };
