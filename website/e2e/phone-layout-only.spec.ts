import { expect, test, type Locator, type Page } from '@playwright/test';
import { SCREENS } from '../components/phone/screen-registry';

const LAYOUT_ONLY = SCREENS.filter((screen) => screen.group === 'layout-only');
const NOTE = 'Actions work in the installed app.';

/** Excluded screens from the spec: first-run setup, release-hidden and Zepp sign-in. */
const EXCLUDED = [
  'setup',
  'setup-welcome',
  'about-you',
  'bluetooth',
  'find-strap',
  'connect',
  'first-sync',
  'strap-alarms',
  'strap-hr-alerts',
  'strap-off-body',
  'phone-alert-options',
  'zepp-sign-in',
];

const CHUNK = 7;

function phone(page: Page): Locator {
  return page.getByRole('region', {
    name: 'Interactive demo of the Heliolytics Android app (sample data)',
  });
}

function screen(page: Page): Locator {
  return page.locator('[data-phone-screen]');
}

/** Opens one screen by deep link, on a fresh document so the initial hash is read. */
async function openDeepLink(page: Page, id: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/?screen=${encodeURIComponent(id)}#phone=${encodeURIComponent(id)}`);
  await expect(phone(page)).toBeVisible();
  // The replica hydrates from its own chunk; React tags the DOM once it has.
  await expect
    .poll(() => screen(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactFiber'))))
    .toBe(true);
  await phone(page).scrollIntoViewIfNeeded();
}

test.describe('phone layout-only screens', () => {
  test('the registry covers every tier 2 id and no excluded screen', () => {
    expect(LAYOUT_ONLY.length).toBeGreaterThan(30);
    for (const screen of LAYOUT_ONLY) {
      expect(screen.tier).toBe(2);
      expect(EXCLUDED).not.toContain(screen.id);
    }
  });

  test('a run offers a heart rate limit, then Pause and Stop without a lap counter', async ({ page }) => {
    await openDeepLink(page, 'today');
    const current = screen(page).last();
    await current.getByRole('button', { name: 'Start workout' }).click();
    await expect(current.getByText('Strength and HIIT')).toBeVisible();
    await expect(current.getByText('Time, heart rate and calories')).toHaveCount(2);
    await current.getByRole('button', { name: 'Start running' }).click();
    await expect(current.getByText('Buzz above')).toBeVisible();
    await expect(current.getByText('160 bpm')).toBeVisible();
    await expect(current.getByText(/intervals|halfway/i)).toHaveCount(0);
    await current.getByRole('button', { name: 'Start run', exact: true }).click();
    await expect(current.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect(current.getByRole('button', { name: 'Lap' })).toHaveCount(0);
    await current.getByRole('button', { name: 'Stop', exact: true }).click();
    await expect(current.getByRole('button', { name: 'More' })).toBeVisible();
    await expect(current.getByText('3 km · Fastest')).toBeVisible();
  });

  test('root tabs reach every tier 2 entry cluster', async ({ page }) => {
    test.setTimeout(120_000);
    await openDeepLink(page, 'today');
    const current = () => screen(page);
    const title = (text: string) => expect(current().locator('[data-phone-title]').last()).toHaveText(text);

    // Today → Strap → Battery.
    await phone(page).getByRole('button', { name: /^Strap:/ }).click();
    await current().getByRole('button', { name: 'Battery', exact: true }).click();
    await title('Strap battery');
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();

    // Today (one day back, where the night is scored) → Sleep → Night → Delete sleep → Deleted sleep.
    await phone(page).getByRole('button', { name: 'Previous day' }).click();
    await phone(page).getByRole('button', { name: /^Sleep:/ }).click();
    await current().getByRole('button', { name: 'Delete this sleep' }).click();
    await title('Delete sleep');
    await current().getByRole('button', { name: 'Delete', exact: true }).click();
    await title('Deleted sleep');
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();

    // Today → Sleep → Night → Plan → Sleep plan → Wake buzz.
    await phone(page).getByRole('button', { name: /^Sleep:/ }).click();
    await current().getByRole('button', { name: 'Plan', exact: true }).click();
    await title('Sleep plan');
    await current().getByRole('button', { name: /^Wake buzz/ }).click();
    await title('Wake buzz');
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await current().getByRole('button', { name: /^Wind-down/ }).click();
    await title('Wind-down reminder');
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();

    // Today → Trends → Your week → All workouts → Add workout → Edit workout.
    const nav = phone(page).getByRole('navigation', { name: 'Phone tabs' });
    await nav.getByRole('button', { name: 'Trends' }).click();
    await current().getByRole('button', { name: 'Your week' }).click();
    await current().getByRole('button', { name: 'All workouts' }).click();
    await current().getByRole('button', { name: 'Add workout' }).click();
    await title('Edit workout');
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();

    // You → Goals.
    await nav.getByRole('button', { name: 'You' }).click();
    await current().getByRole('button', { name: 'Goals', exact: true }).click();
    await title('Goals');
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();

    // You → Band alerts → Allowed apps → App buzz pattern.
    await current().getByRole('button', { name: /^Band alerts/ }).click();
    await title('Band alerts');
    await current().getByRole('button', { name: /^Allowed apps/ }).click();
    await title('Allowed apps');
    await current().getByRole('button', { name: 'WhatsApp buzz pattern' }).click();
    await title('App buzz pattern');
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
    await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();

    // You → Settings → Data dump.
    await nav.getByRole('button', { name: 'You' }).click();
    await current().getByRole('button', { name: 'Settings' }).click();
    await current().getByRole('button', { name: /^Data dump/ }).click();
    await title('Data dump');
  });

  for (let index = 0; index < LAYOUT_ONLY.length; index += CHUNK) {
    const chunk = LAYOUT_ONLY.slice(index, index + CHUNK);
    const name = `${chunk[0]!.id} … ${chunk[chunk.length - 1]!.id}`;

    test(`opens each screen with its title and the note: ${name}`, async ({ page }) => {
      test.setTimeout(180_000);
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      for (const def of chunk) {
        await openDeepLink(page, def.id);
        const current = screen(page);
        const title = current.locator('[data-phone-title]');

        await expect(title).toHaveText(def.title);
        // Today animates out under the pushed screen; its controls must be gone.
        await expect(current.locator('header')).toHaveCount(1);
        await expect(current.getByText(NOTE)).toHaveCount(1);
        await expect(current.getByText(NOTE)).toBeVisible();

        // Every control but Back and the entries that open another screen is
        // disabled, so nothing can look as if it saved.
        const enabled = await current.evaluate((el) =>
          Array.from(el.querySelectorAll<HTMLElement>('button, input, [role="switch"], [role="radio"]'))
            .filter((node) => {
              if (node.getAttribute('aria-label') === 'Back') return false;
              if (node.closest('[data-phone-entry]')) return false;
              if ((node as HTMLButtonElement).disabled) return false;
              return node.getAttribute('aria-disabled') !== 'true';
            })
            .map((node) => `${node.tagName.toLowerCase()}:${(node.textContent ?? '').trim().slice(0, 40)}`),
        );
        expect(enabled).toEqual([]);

        // Nothing overflows the 389.5 px logical screen at a 390 px viewport.
        const overflow = await current.evaluate((el) => ({
          screen: el.scrollWidth - el.clientWidth,
          page: document.documentElement.scrollWidth - window.innerWidth,
        }));
        expect(overflow.screen).toBeLessThanOrEqual(1);
        expect(overflow.page).toBeLessThanOrEqual(1);

        // Back returns to the root tab the visitor came from.
        await phone(page).getByRole('button', { name: 'Back', exact: true }).last().click();
        await expect(current.locator('[data-phone-title]')).toHaveCount(0);
        const nav = phone(page).getByRole('navigation', { name: 'Phone tabs' });
        await expect(nav).toBeVisible();
      }

      expect(errors).toEqual([]);
    });
  }
});
