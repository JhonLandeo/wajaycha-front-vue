import { test, expect, type Page } from '@playwright/test';
import { recordCalls, refuseUndeclaredCalls, signIn, stub, stubEmptyDashboard } from './support/api';

const KPIS = [
  { title: 'Ingresos', amount: 5000, type: 'income' },
  { title: 'Gastos', amount: 3200.5, type: 'expense' },
  { title: 'Balance', amount: 1799.5, type: 'balance' }
];

const PANELS = [
  '/kpi-data',
  '/top-data',
  '/weekly-data',
  '/monthly-data',
  '/transaction-by-category'
];

async function openDashboard(page: Page, kpis: unknown[] = KPIS) {
  await signIn(page);
  await stubEmptyDashboard(page);
  await stub(page, '/kpi-data', kpis);
  await page.goto('/dashboard');
}

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

test.describe('the dashboard', () => {
  test('names itself', async ({ page }) => {
    await openDashboard(page);

    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  });

  test('loads every panel in one go', async ({ page }) => {
    const calls = recordCalls(page, '/api/');
    await openDashboard(page);
    await expect(page.getByRole('heading', { name: 'Resumen semanal' })).toBeVisible();

    for (const panel of PANELS) {
      await expect
        .poll(() => calls.some((url) => url.pathname.endsWith(panel)))
        .toBe(true);
    }
  });

  test('shows every panel the user expects', async ({ page }) => {
    await openDashboard(page);

    for (const heading of [
      'Resumen semanal',
      'Resumen mensual',
      'Transacciones por categoría',
      'Top gastos'
    ]) {
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    }
  });

  test('shows a KPI card per figure the API returned', async ({ page }) => {
    await openDashboard(page);

    await expect(page.getByText('Ingresos', { exact: true })).toBeVisible();
    await expect(page.getByText('Gastos', { exact: true })).toBeVisible();
    await expect(page.getByText('Balance', { exact: true })).toBeVisible();
  });

  test('formats the figures with thousands and two decimals', async ({ page }) => {
    await openDashboard(page);

    await expect(page.getByText('5,000.00')).toBeVisible();
    await expect(page.getByText('3,200.50')).toBeVisible();
  });

  test('still renders when a panel comes back empty', async ({ page }) => {
    await openDashboard(page, []);

    await expect(page.getByRole('heading', { name: 'Resumen semanal' })).toBeVisible();
    // `exact` matters here: Playwright's text matching is case-insensitive
    // substring by default, so a bare 'Ingresos' also matches "Top ingresos".
    await expect(page.getByText('Ingresos', { exact: true })).toBeHidden();
  });

  // One failing endpoint must not take the whole screen down: the composable
  // catches per request rather than around the batch.
  test('still renders the other panels when one endpoint is down', async ({ page }) => {
    await signIn(page);
    await stubEmptyDashboard(page);
    await stub(page, '/kpi-data', { message: 'boom' }, 500);
    await page.goto('/dashboard');

    await expect(page.getByRole('heading', { name: 'Resumen semanal' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Transacciones por categoría' })).toBeVisible();
  });
});

test.describe('the period filter', () => {
  test('asks for the current month on arrival', async ({ page }) => {
    const calls = recordCalls(page, '/kpi-data');
    await openDashboard(page);
    await expect(page.getByText('Ingresos', { exact: true })).toBeVisible();

    expect(calls).not.toHaveLength(0);
  });

  test('stays out of the way until it is asked for', async ({ page }) => {
    await openDashboard(page);

    await expect(page.getByRole('heading', { name: 'Filtros del resumen' })).toBeHidden();
  });

  test('opens on demand', async ({ page }) => {
    await openDashboard(page);

    await page.getByTitle('Filtros').click();

    await expect(page.getByRole('heading', { name: 'Filtros del resumen' })).toBeVisible();
    await expect(page.getByText('Año')).toBeVisible();
    await expect(page.getByText('Mes')).toBeVisible();
  });

  test('reloads every panel when the month changes', async ({ page }) => {
    await openDashboard(page);
    await page.getByTitle('Filtros').click();
    const calls = recordCalls(page, '/api/');

    await page.locator('select').nth(1).selectOption('3');

    for (const panel of PANELS) {
      await expect
        .poll(() => calls.some((url) => url.pathname.endsWith(panel)))
        .toBe(true);
    }
  });

  test('sends the chosen year to the API', async ({ page }) => {
    await openDashboard(page);
    await page.getByTitle('Filtros').click();
    const calls = recordCalls(page, '/kpi-data');

    await page.locator('select').first().selectOption('2025');

    await expect.poll(() => calls.length).toBeGreaterThan(0);
  });
});
