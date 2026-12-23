import type { Page } from '@playwright/test';
import { refusal, SERVER, test, type Answer, type FakeServer } from './fake-server';
import { expect, expectVisibleFocus } from './fixtures';

const HOST = new URL(SERVER).host;
const KEY = 'heliolytics.server';
const LOGIN = '/api/auth/login';
const LOGOUT = '/api/auth/logout';
const COVERAGE = '/api/metrics/coverage';
/** What the browser itself logs for a request that fails or is refused. */
const REQUEST_ERRORS = [/Failed to load resource/, /blocked by CORS policy/];

const MESSAGES = {
  unreachable:
    'No server answers at this address. Check it, and that your server is running. If your browser asks for permission to reach your local network, allow it.',
  blocked: 'This server answers, but does not accept the dashboard. Update it with ./heliolytics update, or check the address.',
  notHeliolytics: 'This is not a Heliolytics server. Check the address.',
  unknownVersion: 'This server uses a version this dashboard does not know. Reload this page and try again.',
  failed: 'The server could not sign you in. Try again.',
  ended: 'Your server ended this sign-in. It was revoked, or the password changed. Sign in again.',
  signedOut: 'Signed out.',
  revoke:
    'Signed out here, but your server did not confirm it. To cancel this sign-in there too, run ./heliolytics devices, then ./heliolytics revoke ID.',
};

const urlField = (page: Page) => page.getByLabel('Server URL');
const passwordField = (page: Page) => page.getByLabel('Password', { exact: true });
const connectButton = (page: Page) => page.getByRole('button', { name: 'Connect', exact: true });
const alert = (page: Page, text: string) => page.getByRole('alert').filter({ hasText: text });
const notice = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });
const dashboard = (page: Page) => page.getByRole('tablist', { name: 'Dashboard views' });
const account = (page: Page, host = HOST) => page.getByRole('button', { name: `Server ${host}`, exact: true });
const stored = (page: Page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));

/** React tags the DOM once it has hydrated; a submit before that does nothing. */
async function hydrated(page: Page) {
  await expect
    .poll(() => page.locator('form').evaluate((form) => Object.keys(form).some((key) => key.startsWith('__reactFiber'))))
    .toBe(true);
}

async function openForm(page: Page) {
  await page.goto('/connect/');
  await hydrated(page);
}

async function submit(page: Page, url = SERVER, password = 'correct horse') {
  await urlField(page).fill(url);
  await passwordField(page).fill(password);
  await connectButton(page).click();
}

async function connect(page: Page, url = SERVER) {
  await openForm(page);
  await submit(page, url);
  await expect(page).toHaveURL('/dashboard/');
}

/** A sign-in already in the browser, as an earlier visit left it. */
async function remember(page: Page, token: string) {
  await page.goto('/demo/');
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [
    KEY,
    JSON.stringify({ url: SERVER, serverId: 'server-1', token }),
  ]);
}

async function signOut(page: Page) {
  await account(page).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/connect/');
}

test('a correct URL and password open the dashboard, and reopening goes straight to it', async ({ page, context, server }) => {
  await openForm(page);
  await expect(urlField(page)).toBeFocused();
  await submit(page, `  ${SERVER}/some/path/  `);
  await expect(page).toHaveURL('/dashboard/');
  await expect(page).toHaveTitle('Your data · Heliolytics dashboard');
  await expect(dashboard(page)).toBeVisible();
  await expect(account(page)).toBeVisible();
  const status = page.getByRole('banner').getByLabel('Sync status');
  await expect(status).toContainText('Data available');
  await expect(status).toContainText('Last ingest 22 Dec, 01:30 IST');
  await expect(status).toContainText('Data through 22 Dec');
  await expect(status).toContainText('2 data streams');

  await expect.poll(() => server.requests.length).toBe(6);
  expect(server.requests.slice(0, 3).map((request) => request.path)).toEqual(['/version', LOGIN, COVERAGE]);
  const body = JSON.parse(server.sent(LOGIN)[0]!.body!);
  expect(body).toEqual({ password: 'correct horse', deviceName: expect.stringMatching(/^Chrome on \w+$/), client: 'dashboard' });
  expect(server.sent(COVERAGE)[0]!.headers.authorization).toBe('Bearer token-1');
  expect(server.requests.filter((request) => 'cookie' in request.headers)).toEqual([]);

  const saved = await stored(page);
  expect(Object.keys(saved)).toEqual([KEY]);
  expect(JSON.parse(saved[KEY]!)).toEqual({ url: SERVER, serverId: 'server-1', token: 'token-1' });
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  expect(await context.cookies()).toEqual([]);

  await page.close();
  const reopened = await context.newPage();
  for (const route of ['/', '/connect/']) {
    await reopened.goto(route);
    await expect(reopened).toHaveURL('/dashboard/');
    await expect(dashboard(reopened)).toBeVisible();
  }
  expect(server.sent(LOGIN)).toHaveLength(1);
});

test('the head script alone sends a signed-in browser on and keeps a signed-out one off the dashboard', async ({
  page,
  expectedErrors,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await remember(page, 'token-1');
  await page.route('**/_next/static/**/*.js', (route) => route.abort());

  for (const route of ['/', '/connect/']) {
    await page.goto(route);
    await expect(page).toHaveURL('/dashboard/');
  }
  await page.evaluate((key) => localStorage.setItem(key, '{"url":"https://health.example.com"}'), KEY);
  await page.goto('/dashboard/');
  await expect(page).toHaveURL('/');
});

test('client navigation from the demo to the form lands on the dashboard when signed in', async ({ page, server }) => {
  await remember(page, server.issueToken());
  await page.goto('/demo/');
  await page.getByRole('link', { name: 'Connect your server' }).click();
  await expect(page).toHaveURL('/dashboard/');
  await expect(dashboard(page)).toBeVisible();
});

for (const { name, typed, message } of [
  { name: 'an http address', typed: 'http://health.example.com', message: 'Use an address that starts with https://.' },
  { name: 'an address that cannot be read', typed: 'https://health example.com', message: 'This address is not valid.' },
]) {
  test(`${name} is refused under the URL field and nothing is sent`, async ({ page, server }) => {
    await openForm(page);
    await submit(page, typed);
    await expect(alert(page, message)).toBeVisible();
    await expect(urlField(page)).toHaveAccessibleDescription(message);
    await expect(urlField(page)).toBeFocused();
    await expect(urlField(page)).toHaveValue(typed);
    expect(server.requests).toEqual([]);
  });
}

const VERSION = { product: 'heliolytics', version: '9.0.0', apiVersion: 1, commit: null, builtAt: null };
for (const { name, set, message } of [
  { name: 'nothing answers', set: (server: FakeServer) => server.takeDown(), message: MESSAGES.unreachable },
  {
    name: 'an old server does not allow the dashboard',
    set: (server: FakeServer) =>
      server.answer('/version', { json: VERSION, headers: { 'access-control-allow-origin': 'https://other.example' } }),
    message: MESSAGES.blocked,
  },
  ...(
    [
      ['has no version page', { status: 404, body: 'Not found', contentType: 'text/plain' }],
      ['is another product', { json: { ...VERSION, product: 'something' } }],
      ['does not answer in JSON', { body: '<!doctype html>', contentType: 'text/html' }],
      ['answers JSON null', { body: 'null', contentType: 'application/json' }],
    ] satisfies [string, Answer][]
  ).map(([what, answer]) => ({
    name: `the address ${what}`,
    set: (server: FakeServer) => server.answer('/version', answer),
    message: MESSAGES.notHeliolytics,
  })),
  {
    name: 'the server has a newer API',
    set: (server: FakeServer) => server.answer('/version', { json: { ...VERSION, apiVersion: 2 } }),
    message: MESSAGES.unknownVersion,
  },
]) {
  test(`when ${name}, the form says so and never sends the password`, async ({ page, server, expectedErrors }) => {
    expectedErrors.push(...REQUEST_ERRORS);
    set(server);
    await openForm(page);
    await submit(page);
    await expect(alert(page, message)).toBeVisible();
    await expect(connectButton(page)).toBeVisible();
    if (message === MESSAGES.unknownVersion) await expect(urlField(page)).toHaveAccessibleDescription('');
    else {
      await expect(urlField(page)).toHaveAccessibleDescription(message);
      await expect(urlField(page)).toHaveAttribute('aria-invalid', 'true');
      await expect(urlField(page)).toBeFocused();
    }
    await expect(urlField(page)).toHaveValue(SERVER);
    expect(server.sent(LOGIN)).toEqual([]);
    expect(server.requests.filter((request) => request.body?.includes('correct horse'))).toEqual([]);
    expect(await stored(page)).toEqual({});

    await urlField(page).press('End');
    await urlField(page).press('x');
    await expect(alert(page, message)).toHaveCount(0);
  });
}

test('a wrong password keeps the URL, clears the field and takes focus, and the right one then works', async ({
  page,
  expectedErrors,
  server,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await openForm(page);
  await submit(page, SERVER, 'wrong');
  await expect(alert(page, 'Wrong password.')).toBeVisible();
  await expect(passwordField(page)).toHaveAccessibleDescription('Wrong password.');
  await expect(passwordField(page)).toBeFocused();
  await expect(passwordField(page)).toHaveValue('');
  await expect(urlField(page)).toHaveValue(SERVER);
  expect(await stored(page)).toEqual({});

  await page.keyboard.type(server.password);
  await expect(alert(page, 'Wrong password.')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/dashboard/');
});

for (const { name, answer, message } of [
  {
    name: '45 seconds of too many tries',
    answer: refusal(429, 'rate_limited', { 'Retry-After': '45' }),
    message: 'Too many tries. Try again in 45 seconds.',
  },
  {
    name: '90 seconds of too many tries',
    answer: refusal(429, 'rate_limited', { 'Retry-After': '90' }),
    message: 'Too many tries. Try again in 2 minutes.',
  },
  { name: 'too many tries with no wait', answer: refusal(429, 'rate_limited'), message: 'Too many tries. Try again later.' },
  {
    name: 'a server with no password',
    answer: refusal(503, 'not_set_up'),
    message: 'This server has no password yet. Set one with ./heliolytics password, then try again.',
  },
  { name: 'a busy server', answer: refusal(503, 'server_busy'), message: 'The server is busy. Try again in a moment.' },
  { name: 'a refused request body', answer: refusal(400, 'invalid_body'), message: MESSAGES.failed },
  { name: 'a proxy error page', answer: { status: 502, body: 'Bad gateway', contentType: 'text/html' }, message: MESSAGES.failed },
]) {
  test(`${name} is explained above the button`, async ({ page, server, expectedErrors }) => {
    expectedErrors.push(...REQUEST_ERRORS);
    server.answer(LOGIN, answer);
    await openForm(page);
    await submit(page);
    await expect(alert(page, message)).toBeVisible();
    await expect(passwordField(page)).toHaveValue('correct horse');
    expect(await stored(page)).toEqual({});

    server.answer(LOGIN);
    await connectButton(page).click();
    await expect(page).toHaveURL('/dashboard/');
  });
}

test('a server that stops answering after the version check is reported as unreachable', async ({
  page,
  server,
  expectedErrors,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  server.takeDown(LOGIN);
  await openForm(page);
  await submit(page);
  await expect(alert(page, MESSAGES.unreachable)).toBeVisible();
  await expect(urlField(page)).toHaveAttribute('aria-invalid', 'false');
});

test('the password does not follow a redirect', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  server.answer(LOGIN, { status: 307, headers: { location: `${SERVER}/elsewhere` } });
  const followed: string[] = [];
  page.on('request', (request) => request.url().endsWith('/elsewhere') && followed.push(request.url()));
  await openForm(page);
  await submit(page);
  await expect(alert(page, MESSAGES.unreachable)).toBeVisible();
  expect(followed).toEqual([]);
});

test('a double click and another Enter sign in once', async ({ page, server }) => {
  const release = server.hold(LOGIN);
  await openForm(page);
  await urlField(page).fill(SERVER);
  await passwordField(page).fill(server.password);
  await connectButton(page).dblclick();

  await expect(page.getByRole('button', { name: 'Connecting…' })).toBeVisible();
  await expect(notice(page, 'Connecting to your server.')).toHaveCount(1);
  await expect(urlField(page)).toHaveAttribute('readonly', '');
  await expect(passwordField(page)).toHaveAttribute('readonly', '');
  await passwordField(page).press('Enter');
  await expect.poll(() => server.sent(LOGIN).length).toBe(1);

  release();
  await expect(page).toHaveURL('/dashboard/');
  expect(server.sent('/version')).toHaveLength(1);
  expect(server.sent(LOGIN)).toHaveLength(1);
});

test('leaving during the check sends no password', async ({ page, server }) => {
  const release = server.hold('/version');
  await openForm(page);
  await submit(page);
  await expect.poll(() => server.sent('/version').length).toBe(1);

  const dropped = page.waitForEvent('requestfailed', (request) => request.url() === `${SERVER}/version`);
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page).toHaveURL('/');
  await dropped;
  release();

  await page.getByRole('link', { name: 'Connect your server' }).click();
  await expect(connectButton(page)).toBeVisible();
  expect(server.sent(LOGIN)).toEqual([]);
  expect(await stored(page)).toEqual({});
});

test('leaving during the sign-in saves nothing and signs the new token out', async ({ page, server }) => {
  const release = server.hold(LOGIN);
  await page.goto('/');
  await page.getByRole('link', { name: 'Connect your server' }).click();
  await hydrated(page);
  await submit(page);
  await expect.poll(() => server.sent(LOGIN).length).toBe(1);
  await page.goBack();
  await expect(page).toHaveURL('/');
  release();

  await expect.poll(() => server.sent(LOGOUT).map((request) => request.headers.authorization)).toEqual(['Bearer token-1']);
  await expect.poll(() => server.tokens.size).toBe(0);
  expect(await stored(page)).toEqual({});
  await expect(page).toHaveURL('/');
});

test('an abandoned sign-in whose sign-out fails says how to cancel it', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  server.answer(LOGOUT, refusal(500, 'internal'));
  const release = server.hold(LOGIN);
  await page.goto('/');
  await page.getByRole('link', { name: 'Connect your server' }).click();
  await hydrated(page);
  await submit(page);
  await expect.poll(() => server.sent(LOGIN).length).toBe(1);
  await page.goBack();
  const refused = page.waitForResponse(`${SERVER}${LOGOUT}`);
  release();
  await refused;

  await page.getByRole('link', { name: 'Connect your server' }).click();
  await expect(notice(page, MESSAGES.revoke)).toBeVisible();
});

test('a sign-in the server has ended returns to the form with the reason and the URL', async ({
  page,
  server,
  expectedErrors,
}) => {
  expectedErrors.push(...REQUEST_ERRORS);
  await remember(page, 'revoked');
  await page.goto('/dashboard/');
  await expect(page).toHaveURL('/connect/');
  await expect(notice(page, MESSAGES.ended)).toBeVisible();
  await expect(urlField(page)).toHaveValue(SERVER);
  await expect(passwordField(page)).toBeFocused();
  expect(await stored(page)).toEqual({ [KEY]: JSON.stringify({ url: SERVER }) });

  await passwordField(page).fill(server.password);
  await connectButton(page).click();
  await expect(page).toHaveURL('/dashboard/');
});

test('a sign-in that ends while the dashboard is open returns to the form', async ({ page, server, expectedErrors }) => {
  expectedErrors.push(...REQUEST_ERRORS);
  server.coverage.hasData = false;
  await connect(page);
  await expect(heading(page, 'No data yet')).toBeVisible();
  server.tokens.clear();
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page).toHaveURL('/connect/');
  await expect(notice(page, MESSAGES.ended)).toBeVisible();
});

test('sign out cancels the token on the server and keeps only the URL', async ({ page, server }) => {
  await connect(page);
  await expect(dashboard(page)).toBeVisible();
  const answered = page.waitForResponse(`${SERVER}${LOGOUT}`);
  await signOut(page);
  await answered;

  await expect(notice(page, MESSAGES.signedOut)).toBeVisible();
  await expect(urlField(page)).toHaveValue(SERVER);
  await expect(passwordField(page)).toBeFocused();
  expect(server.sent(LOGOUT)[0]!.headers.authorization).toBe('Bearer token-1');
  expect(server.tokens.size).toBe(0);
  expect(await stored(page)).toEqual({ [KEY]: JSON.stringify({ url: SERVER }) });

  await page.goto('/dashboard/');
  await expect(page).toHaveURL('/');
  await page.getByRole('link', { name: 'Connect your server' }).click();
  await expect(urlField(page)).toHaveValue(SERVER);
  await expect(passwordField(page)).toBeFocused();
});

for (const { name, broken, message } of [
  { name: 'the server is down', broken: (server: FakeServer) => server.takeDown(), message: MESSAGES.revoke },
  {
    name: 'the server fails',
    broken: (server: FakeServer) => server.answer(LOGOUT, refusal(500, 'internal')),
    message: MESSAGES.revoke,
  },
  { name: 'the token is already gone', broken: (server: FakeServer) => server.tokens.clear(), message: MESSAGES.signedOut },
]) {
  test(`sign out still removes the sign-in here when ${name}`, async ({ page, server, expectedErrors }) => {
    expectedErrors.push(...REQUEST_ERRORS);
    await connect(page);
    await expect(dashboard(page)).toBeVisible();
    broken(server);
    const settled = Promise.race([
      page.waitForEvent('requestfailed', (request) => request.url().endsWith(LOGOUT)),
      page.waitForResponse(`${SERVER}${LOGOUT}`),
    ]);
    await signOut(page);
    await settled;
    await expect(notice(page, message)).toBeVisible();
    expect(await stored(page)).toEqual({ [KEY]: JSON.stringify({ url: SERVER }) });
  });
}

test('signing in and out in one tab does the same in the other', async ({ page, context }) => {
  const other = await context.newPage();
  await openForm(other);
  await connect(page);
  await expect(other).toHaveURL('/dashboard/');
  await expect(dashboard(other)).toBeVisible();

  await signOut(page);
  await expect(other).toHaveURL('/connect/');
  await expect(urlField(other)).toHaveValue(SERVER);
});

test('a new server says to sync from the app and can be checked again', async ({ page, server }) => {
  server.coverage = { hasData: false, lastIngestAt: null, dataThrough: null, types: { '0x01': null }, cursors: {} };
  await connect(page);
  await expect(heading(page, 'No data yet')).toBeVisible();
  await expect(page.getByText('Open the Heliolytics app and sync your strap. Your data then appears here.')).toBeVisible();
  await expect(page.getByRole('banner').getByLabel('Sync status')).toContainText('Last ingest unknown');

  server.coverage.hasData = true;
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(dashboard(page)).toBeVisible();
});

for (const width of [1440, 375]) {
  test(`at ${width} px a failed read keeps the sign-in and can be retried`, async ({ page, server, expectedErrors }) => {
    expectedErrors.push(...REQUEST_ERRORS);
    await page.setViewportSize({ width, height: 800 });
    server.takeDown(COVERAGE);
    await connect(page);
    const main = page.getByRole('main');
    const header = page.getByRole('banner');
    await expect(main.getByRole('alert')).toHaveText('Your server cannot be reached. You are still signed in.');
    await expect(header.getByText('Last ingest unknown').filter({ visible: true })).toBeVisible();
    await expect(header.getByRole('button', { name: 'Try again' })).toHaveCount(0);
    expect(Object.values(await stored(page))[0]).toContain('token-1');

    server.bringUp();
    server.answer(COVERAGE, refusal(500, 'internal'));
    await main.getByRole('button', { name: 'Try again' }).click();
    await expect(main.getByRole('alert')).toHaveText('Your server could not answer.');

    server.answer(COVERAGE);
    const release = server.hold(COVERAGE);
    await main.getByRole('button', { name: 'Try again' }).click();
    await expect(header.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(1);
    release();
    await expect(dashboard(page)).toBeVisible();
    await expect(header.getByText('Data through 22 Dec').filter({ visible: true })).toBeVisible();
  });
}

const sidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('at 375 px a long host name makes nothing scroll sideways', async ({ page, server }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  const host = `a-home-server-with-a-really-long-name-in-the-hallway-cupboard.${HOST}`;
  await connect(page, `https://${host}`);
  await expect(dashboard(page)).toBeVisible();
  expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

  await account(page, host).click();
  const menu = page.getByRole('menu');
  await expect(menu).toContainText(`https://${host}`);
  const box = (await menu.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(375);
  expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(urlField(page)).toHaveValue(`https://${host}`);
  expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  expect(server.tokens.size).toBe(0);
});

test('the keyboard alone opens the account menu and signs out', async ({ page }) => {
  await connect(page);
  await expect(dashboard(page)).toBeVisible();
  await page.keyboard.press('Tab');
  await expectVisibleFocus(account(page));
  await page.keyboard.press('Enter');
  await expectVisibleFocus(page.getByRole('menuitem', { name: 'Refresh' }));
  await page.keyboard.press('ArrowDown');
  const item = page.getByRole('menuitem', { name: 'Sign out' });
  await expectVisibleFocus(item);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expectVisibleFocus(account(page));
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await expect(item).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/connect/');
  await expect(passwordField(page)).toBeFocused();
});

for (const value of [
  '{oops',
  'null',
  '"text"',
  '{"url":5}',
  '{"url":"nonsense","serverId":"server-1","token":"token-1"}',
]) {
  test(`saved text ${value} counts as nothing saved`, async ({ page }) => {
    await page.goto('/demo/');
    await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [KEY, value]);
    await page.goto('/dashboard/');
    await expect(page).toHaveURL('/');
    await openForm(page);
    await expect(urlField(page)).toHaveValue('');
    await expect(urlField(page)).toBeFocused();
  });
}

test('when the browser cannot save, the sign-in lasts until reload', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await connect(page);
  await expect(dashboard(page)).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL('/');
});
