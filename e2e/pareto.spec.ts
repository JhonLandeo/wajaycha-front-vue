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
    planned_income: 3416,
    total_budgeted: 2744.9,
    total_income: 3416,
    total_expense: 1500,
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
    planned_income: 3416,
    total_budgeted: 2744.9,
    total_income: 3416,
    total_expense: 1500,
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

test.describe('the pareto screen', () => {
  test('shows the planned income and what is unassigned', async ({ page }) => {
    await openPareto(page);

    await expect(page.getByRole('region', { name: 'Ingreso planificado' })).toBeVisible();
    await expect(page.getByText(/sin asignar/i)).toBeVisible();
    await expect(page.getByText(/3,416\.00/).first()).toBeVisible();
    await expect(page.getByText(/671\.10/)).toBeVisible();
  });

  test('shows a card per classification', async ({ page }) => {
    await openPareto(page);

    await expect(page.getByRole('heading', { name: 'Vital' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Prescindible' })).toBeVisible();
  });

  test('shows the budget and what has been spent against it, in soles', async ({ page }) => {
    await openPareto(page, [CLASSIFICATIONS[0]]);

    await expect(page.getByText('2,000.00').first()).toBeVisible();
    await expect(page.getByText('1,500.00').first()).toBeVisible();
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

    await page.locator('.modern-select').first().click();
    await page.locator('.vs__dropdown-option').filter({ hasText: 'Marzo' }).click();

    await expect.poll(() => calls.at(-1)?.searchParams.get('month')).toBe('3');
  });

  test('reloads for the year the user picked', async ({ page }) => {
    await openPareto(page);
    const calls = recordCalls(page, '/pareto-classification');

    await page.locator('.modern-select').nth(1).click();
    await page.locator('.vs__dropdown-option').filter({ hasText: '2025' }).click();

    await expect.poll(() => calls.at(-1)?.searchParams.get('year')).toBe('2025');
  });

  test('drops the month filter entirely when every month is wanted', async ({ page }) => {
    await openPareto(page);
    const calls = recordCalls(page, '/pareto-classification');

    await page.locator('.modern-select').first().click();
    await page.locator('.vs__dropdown-option').filter({ hasText: 'Todos los meses' }).click();

    // Axios omits a null parameter rather than sending the string "null".
    await expect.poll(() => calls.at(-1)?.searchParams.has('month')).toBe(false);
  });
});

/**
 * En un telefono esta pantalla se usa para VER si el mes va bien. La tarjeta de
 * escritorio contesta otra cosa —seis cifras de cabecera, las categorias y los
 * sobres abiertos— y su forma de mover una categoria es arrastrarla a otra
 * banda, gesto que en una sola columna nunca tiene las dos puntas en pantalla.
 */
test.describe('en un telefono', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  const WITH_CATEGORIES = [
    {
      ...CLASSIFICATIONS[0],
      categories: [
        { id: 10, name: 'Supermercado', monthly_budget: 900, budget_period: 'monthly', budget_in_window: 900, spent: 700, type: 'expense' },
        { id: 11, name: 'Farmacia', monthly_budget: 400, budget_period: 'monthly', budget_in_window: 400, spent: 200, type: 'expense' },
        { id: 12, name: 'Delivery', monthly_budget: 300, budget_period: 'monthly', budget_in_window: 300, spent: 100, type: 'expense' },
        { id: 13, name: 'Seguro', monthly_budget: 1200, budget_period: 'yearly', budget_in_window: 1200, spent: 600, type: 'expense' }
      ]
    },
    { ...CLASSIFICATIONS[1], categories: [] }
  ];

  test('contesta si el mes va bien, en plata y no en porcentaje', async ({ page }) => {
    await openPareto(page, CLASSIFICATIONS);

    // 2000 de presupuesto, 1500 gastados: la respuesta es "te quedan 500", no "75%".
    await expect(page.getByText('Te quedan S/ 500.00')).toBeVisible();
    await expect(page.getByText('Te pasaste por S/ 150.00')).toBeVisible();
  });

  test('no ofrece arrastrar nada: la tarjeta de escritorio no se renderiza', async ({ page }) => {
    await openPareto(page, WITH_CATEGORIES);

    await expect(page.getByRole('link', { name: /^Vital/ })).toBeVisible();
    await expect(page.getByText('categorías mensuales')).toHaveCount(0);
    await expect(page.getByText('Arrastra categorías aquí')).toHaveCount(0);
  });

  test('la banda lleva a su propia pantalla, con el periodo puesto', async ({ page }) => {
    await openPareto(page, WITH_CATEGORIES);

    await page.getByRole('link', { name: /^Vital/ }).click();

    await expect(page).toHaveURL(/\/pareto\/1\?month=\d+&year=\d+/);
    await expect(page.getByRole('heading', { name: 'Vital', level: 1 })).toBeVisible();
  });

  test('el detalle ordena por gasto real y marca el corte del 80%', async ({ page }) => {
    await openPareto(page, WITH_CATEGORIES);
    await page.getByRole('link', { name: /^Vital/ }).click();

    // 700 + 200 sobre 1000 de gasto mensual: dos categorias explican el 90%.
    await expect(page.getByText('2 categorías explican el 90% de lo que gastaste')).toBeVisible();
    await expect(page.getByRole('button', { name: /Ver las otras 1 categoría/ })).toBeVisible();

    const names = await page.getByRole('button', { name: /del gasto de la banda/ }).allTextContents();
    expect(names[0]).toContain('Supermercado');
  });

  test('separa el sobre anual del ritmo mensual', async ({ page }) => {
    await openPareto(page, WITH_CATEGORIES);
    await page.getByRole('link', { name: /^Vital/ }).click();

    await expect(page.getByRole('heading', { name: 'Sobres anuales' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Seguro, sobre anual, 50% consumido/ })).toBeVisible();
  });

  test('mueve una categoria de banda con un toque, sin arrastrar', async ({ page }) => {
    await openPareto(page, WITH_CATEGORIES);
    await page.getByRole('link', { name: /^Vital/ }).click();

    const moved: string[] = [];
    await page.route('**/api/categories/10/pareto*', (route) => {
      moved.push(route.request().postData() ?? '');
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.getByRole('button', { name: /^Supermercado/ }).click();
    await page.getByRole('button', { name: 'Prescindible' }).click();

    await expect.poll(() => moved.length).toBe(1);
    expect(JSON.parse(moved[0])).toEqual({ pareto_classification_id: 2 });
  });
});
