import { test, expect, type Page } from '@playwright/test';
import {
  emptyPage,
  refuseUndeclaredCalls,
  signIn,
  stub,
  stubEmptyDashboard
} from './support/api';

/** Every screen a signed-in user can reach, answered with nothing to show. */
async function stubEverySection(page: Page) {
  await stubEmptyDashboard(page);
  await stub(page, '/pareto-classification', { data: [], total: 0 });
  await stub(page, '/categories', emptyPage);
  await stub(page, '/all-categories', []);
  await stub(page, '/transactions', emptyPage);
  await stub(page, '/tags', []);
  await stub(page, '/imports', emptyPage);
  await stub(page, '/get-bank', []);
  await stub(page, '/get-service', []);
  await stub(page, '/reconciliation-candidates', { data: [] });
  await stub(page, '/reconciliation-candidates/auto-merged', { data: [] });
}

const SECTIONS = [
  ['Dashboard', '/dashboard'],
  ['Pareto', '/pareto'],
  ['Categoria', '/category'],
  ['Movimientos', '/transaction'],
  ['Importaciones', '/import'],
  ['Telegram', '/telegram'],
  ['Duplicados', '/duplicates']
] as const;

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
  await signIn(page);
  await stubEverySection(page);
});

test.describe('the sidebar', () => {
  test('offers every section of the app', async ({ page }) => {
    await page.goto('/dashboard');

    const sections = page.getByRole('complementary').getByRole('list').getByRole('link');

    await expect(sections).toHaveCount(7);
  });

  test('names each section once the sidebar is expanded', async ({ page }) => {
    await page.goto('/dashboard');

    await page.getByRole('complementary').hover();

    for (const [label] of SECTIONS) {
      await expect(page.getByRole('link', { name: label })).toBeVisible();
    }
  });

  for (const [label, path] of SECTIONS) {
    test(`takes the user to ${label}`, async ({ page }) => {
      await page.goto('/dashboard');
      await page.getByRole('complementary').hover();

      await page.getByRole('link', { name: label }).click();

      await expect(page).toHaveURL(new RegExp(`${path}$`));
    });
  }
});

/**
 * The only place the phone fix can actually be proven: a real browser, real
 * Tailwind, a 360 px viewport. Everything below is invisible to jsdom, which
 * never computes a media query or a transform.
 *
 * The shell used to assume a mouse. The sidebar only widened on hover, and a
 * phone has no hover — so navigation was unlabelled icons with no way to read
 * them, behind a margin that ate up to 71% of the screen.
 */
test.describe('the sidebar on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  /**
   * `toBeHidden()` would not work here and the reason is worth recording: a
   * translated element still has a bounding box, so Playwright counts it as
   * visible. Off-screen is a position, not a visibility — assert the position.
   */
  test('stays off the screen until it is asked for', async ({ page }) => {
    await page.goto('/dashboard');

    const box = await page.getByRole('complementary').boundingBox();

    expect(box!.x + box!.width).toBeLessThanOrEqual(0);
  });

  /**
   * THE regression this change exists to prevent: `ml-16`/`ml-64` with no
   * breakpoint left the content permanently pushed off a 360 px screen.
   */
  test('does not push the content off the screen', async ({ page }) => {
    await page.goto('/dashboard');

    const main = await page.locator('main').boundingBox();

    expect(main!.x).toBe(0);
    expect(main!.width).toBe(360);
  });

  test('opens from the menu button and names every section', async ({ page }) => {
    await page.goto('/dashboard');

    await page.getByRole('button', { name: 'Abrir menú' }).click();

    for (const [label] of SECTIONS) {
      await expect(page.getByRole('link', { name: label })).toBeVisible();
    }
  });

  test('closes when the section is chosen, instead of covering it', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Abrir menú' }).click();

    await page.getByRole('link', { name: 'Pareto' }).click();

    await expect(page).toHaveURL(/\/pareto$/);
    await expect(async () => {
      const box = await page.getByRole('complementary').boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(0);
    }).toPass();
  });

  test('closes from its own button', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Abrir menú' }).click();

    await page.getByRole('button', { name: 'Cerrar menú' }).click();

    await expect(async () => {
      const box = await page.getByRole('complementary').boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(0);
    }).toPass();
  });

  /** Without the lock the page scrolls behind the open drawer. */
  test('stops the page scrolling behind the open drawer', async ({ page }) => {
    await page.goto('/dashboard');

    await page.getByRole('button', { name: 'Abrir menú' }).click();

    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  });
});

test.describe('breadcrumbs', () => {
  test('always offer a way back home', async ({ page }) => {
    await page.goto('/transaction');

    await expect(
      page.getByRole('navigation', { name: 'Breadcrumb' }).getByText('Inicio')
    ).toBeVisible();
  });

  test('name the section the user is on', async ({ page }) => {
    await page.goto('/transaction');

    await expect(
      page.getByRole('navigation', { name: 'Breadcrumb' }).getByText('Movimientos')
    ).toBeVisible();
  });

  test('do not repeat Inicio as a crumb while on the dashboard', async ({ page }) => {
    await page.goto('/dashboard');

    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('listitem');

    await expect(crumbs).toHaveCount(1);
  });
});

test.describe('an address that does not exist', () => {
  test('lands on the not-found page instead of a blank screen', async ({ page }) => {
    await page.goto('/esta-ruta-no-existe');

    await expect(page.getByRole('heading', { name: '404 Not Found' })).toBeVisible();
  });

  test('leaves the address bar alone so the user can see what they typed', async ({ page }) => {
    await page.goto('/esta-ruta-no-existe');

    await expect(page).toHaveURL(/\/esta-ruta-no-existe$/);
  });
});

test.describe('going back', () => {
  test('returns to the previous section', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('complementary').hover();
    await page.getByRole('link', { name: 'Pareto' }).click();
    await expect(page).toHaveURL(/\/pareto$/);

    await page.goBack();

    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
