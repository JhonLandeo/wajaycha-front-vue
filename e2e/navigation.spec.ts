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
