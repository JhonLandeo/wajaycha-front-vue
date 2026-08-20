import { test, expect, type Page } from '@playwright/test';
import { recordCalls, refuseUndeclaredCalls, signIn, stub } from './support/api';

/**
 * The Pareto view is the reason this product exists: it is where a month of
 * spending turns into "you are over budget on the 20% that costs you 80%".
 */

const CLASSIFICATIONS = [
  {
    id: 1,
    name: 'Vital',
    percentage: 50,
    actual_percentage: 48,
    monthly_budget: 2000,
    spent: 1500,
    percentage_spent: 75,
    categories: []
  },
  {
    id: 2,
    name: 'Prescindible',
    percentage: 20,
    actual_percentage: 22,
    monthly_budget: 800,
    spent: 950,
    percentage_spent: 118,
    categories: []
  }
];

async function openPareto(page: Page, rows: unknown[] = CLASSIFICATIONS) {
  await signIn(page);
  await stub(page, '/pareto-classification', { data: rows, total: rows.length });
  await page.goto('/pareto');
}

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

/**
 * El mismo reporte, con las dos cifras del reparto de ingreso. El backend las
 * repite en cada banda porque la respuesta es una lista pelada.
 */
const WITH_INCOME = CLASSIFICATIONS.map((row) => ({
  ...row,
  total_income: 4232.62,
  total_budgeted: 1724.8
}));

test.describe('the pareto screen', () => {
  test('says how much of the income is still unassigned', async ({ page }) => {
    await openPareto(page, WITH_INCOME);

    // El badge de la banda sigue midiendo el reparto INTERNO: 48% de lo
    // presupuestado. La franja mide contra el ingreso, y son cifras distintas.
    await expect(page.getByText('Ingresos del periodo')).toBeVisible();
    await expect(page.getByText('Sin asignar')).toBeVisible();
    await expect(page.getByText(/59\.2%/)).toBeVisible();

    await page.screenshot({
      path: process.env.PARETO_SHOT ?? 'test-results/pareto-strip.png',
      fullPage: false
    });
  });

  test('never shows a percentage when the window has no income', async ({ page }) => {
    await openPareto(page, CLASSIFICATIONS.map((row) => ({ ...row, total_income: 0, total_budgeted: 1724.8 })));

    await expect(page.getByText('Sin ingresos registrados')).toBeVisible();
    await expect(page.getByText('NaN')).toHaveCount(0);
  });

  test('shows a card per classification', async ({ page }) => {
    await openPareto(page);

    await expect(page.getByRole('heading', { name: 'Vital' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Prescindible' })).toBeVisible();
  });

  test('shows the budget and what has been spent against it, in soles', async ({ page }) => {
    await openPareto(page, [CLASSIFICATIONS[0]]);

    await expect(page.getByText('2,000.00')).toBeVisible();
    await expect(page.getByText('1,500.00')).toBeVisible();
  });

  test('shows the target share next to the one actually configured', async ({ page }) => {
    await openPareto(page, [CLASSIFICATIONS[0]]);

    await expect(page.getByText('Meta: 50%')).toBeVisible();
    await expect(page.getByText('Configurado: 48%')).toBeVisible();
  });

  test('reports progress past a hundred percent when the budget is blown', async ({ page }) => {
    await openPareto(page, [CLASSIFICATIONS[1]]);

    await expect(page.getByText('118%')).toBeVisible();
  });

  test('says so when there is nothing classified for the period', async ({ page }) => {
    await openPareto(page, []);

    await expect(page.getByText('No se encontraron clasificaciones.')).toBeVisible();
  });
});

test.describe('filtering the period', () => {
  test('asks for the current month on arrival', async ({ page }) => {
    const calls = recordCalls(page, '/pareto-classification');
    await openPareto(page);
    await expect(page.getByRole('heading', { name: 'Vital' })).toBeVisible();

    const now = new Date();
    expect(calls[0].searchParams.get('month')).toBe(String(now.getMonth() + 1));
    expect(calls[0].searchParams.get('year')).toBe(String(now.getFullYear()));
  });

  test('reloads for the month the user picked', async ({ page }) => {
    await openPareto(page);
    const calls = recordCalls(page, '/pareto-classification');

    await page.locator('select').first().selectOption('3');

    await expect.poll(() => calls.at(-1)?.searchParams.get('month')).toBe('3');
  });

  test('reloads for the year the user picked', async ({ page }) => {
    await openPareto(page);
    const calls = recordCalls(page, '/pareto-classification');

    await page.locator('select').nth(1).selectOption('2025');

    await expect.poll(() => calls.at(-1)?.searchParams.get('year')).toBe('2025');
  });

  test('drops the month filter entirely when every month is wanted', async ({ page }) => {
    await openPareto(page);
    const calls = recordCalls(page, '/pareto-classification');

    await page.locator('select').first().selectOption({ label: 'Todos los meses' });

    // Axios omits a null parameter rather than sending the string "null".
    await expect.poll(() => calls.at(-1)?.searchParams.has('month')).toBe(false);
  });
});
