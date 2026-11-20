import { test, expect, type Page } from '@playwright/test';
import { recordCalls, refuseUndeclaredCalls, signIn, stub, stubEmptyDashboard } from './support/api';

const KPI_PAYLOAD = {
  total_income: { amount: 5000, title: 'Total de ingresos', type: 'income' },
  total_expense: { amount: 3200.5, title: 'Total de gastos', type: 'expense' },
  balance: { amount: 1799.5, title: 'Balance' }
};

const PACE_PAYLOAD = {
  year: 2026,
  month: 11,
  days_in_month: 30,
  days_elapsed: 10,
  is_current_month: true,
  is_complete_month: false,
  category_count: 2,
  monthly_budget: 1000,
  spent: 200,
  remaining: 800,
  percentage_used: 20,
  pace_budget_to_date: 333.33,
  projected: 600,
  status: 'on_track',
  daily: [
    { day: 1, amount: 100, cumulative: 100 },
    { day: 2, amount: 50, cumulative: 150 },
    { day: 9, amount: 50, cumulative: 200 }
  ]
};

const PANELS = [
  '/kpi-data',
  '/top-data',
  '/monthly-data',
  '/transaction-by-category',
  '/pace-data'
];

async function openDashboard(page: Page, kpis: unknown = KPI_PAYLOAD) {
  await signIn(page);
  await stubEmptyDashboard(page);
  await stub(page, '/kpi-data', kpis as Record<string, unknown>);
  await stub(page, '/pace-data', PACE_PAYLOAD);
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
    await expect(page.getByRole('heading', { name: 'Pareto de gastos por categoría' })).toBeVisible();

    for (const panel of PANELS) {
      await expect
        .poll(() => calls.some((url) => url.pathname.endsWith(panel)))
        .toBe(true);
    }
  });

  test('shows the panels the user sees by default', async ({ page }) => {
    await openDashboard(page);

    for (const heading of [
      'Pareto de gastos por categoría',
      'Ritmo del presupuesto',
      'Ahorro acumulado',
      'Tendencia del año'
    ]) {
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    }

    // The panel the user said adds no value ships hidden, not removed.
    await expect(page.getByRole('heading', { name: 'Mayores movimientos' })).toBeHidden();
  });

  test('shows a KPI card per figure the API returned', async ({ page }) => {
    await openDashboard(page);

    for (const title of ['Ingresos', 'Gastos', 'Balance', 'Tasa de ahorro']) {
      await expect(page.getByTestId('kpi-card').filter({ hasText: title })).toBeVisible();
    }
  });

  test('formats the figures with thousands and two decimals', async ({ page }) => {
    await openDashboard(page);

    await expect(page.getByText('5,000.00')).toBeVisible();
    await expect(page.getByText('3,200.50')).toBeVisible();
  });

  test('still renders the panels when the API returns an empty period', async ({ page }) => {
    await openDashboard(page);

    await expect(page.getByRole('heading', { name: 'Pareto de gastos por categoría' })).toBeVisible();
    await expect(page.getByText('Sin gastos categorizados en el periodo.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ahorro acumulado' })).toBeVisible();
  });

  // One failing endpoint must not take the whole screen down: the composable
  // catches per request rather than around the batch.
  test('still renders the other panels when one endpoint is down', async ({ page }) => {
    await signIn(page);
    await stubEmptyDashboard(page);
    await stub(page, '/kpi-data', { message: 'boom' }, 500);
    await page.goto('/dashboard');

    await expect(page.getByText('No se pudieron cargar todos los datos del resumen.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pareto de gastos por categoría' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ritmo del presupuesto' })).toBeVisible();
  });

  test('lets the user hide, show and persist panels', async ({ page }) => {
    await openDashboard(page);
    await expect(page.getByRole('heading', { name: 'Mayores movimientos' })).toBeHidden();

    await page.getByRole('button', { name: 'Personalizar' }).click();
    await page.getByRole('button', { name: 'Ocultar Ahorro acumulado' }).click();
    await page.getByRole('button', { name: 'Mostrar Mayores movimientos' }).click();
    await page.getByRole('button', { name: 'Listo' }).click();

    await expect(page.getByRole('heading', { name: 'Ahorro acumulado' })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Mayores movimientos' })).toBeVisible();

    await page.reload();

    await expect(page.getByRole('heading', { name: 'Ahorro acumulado' })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Mayores movimientos' })).toBeVisible();
  });

  test('reorders panels with the accessible controls', async ({ page }) => {
    await openDashboard(page);
    await page.getByRole('button', { name: 'Personalizar' }).click();

    const before = await page.getByRole('heading', { name: 'Pareto de gastos por categoría' }).boundingBox();
    await page.getByRole('button', { name: 'Bajar Pareto de gastos' }).click();
    const after = await page.getByRole('heading', { name: 'Pareto de gastos por categoría' }).boundingBox();

    expect(after!.x).toBeGreaterThan(before!.x);
  });
});

test.describe('the period filter', () => {
  test('asks for the current month on arrival', async ({ page }) => {
    const calls = recordCalls(page, '/kpi-data');
    await openDashboard(page);
    await expect(page.getByText('5,000.00')).toBeVisible();

    expect(calls).not.toHaveLength(0);
  });

  test('keeps the drawer closed when the filters fit inline', async ({ page }) => {
    await openDashboard(page);

    await expect(page.getByRole('heading', { name: 'Filtros del resumen' })).toBeHidden();
  });

  test('shows the period filters inline instead of behind the button', async ({ page }) => {
    await openDashboard(page);

    await expect(page.locator('.modern-select:visible')).toHaveCount(2);
    await expect(page.locator('.modern-select:visible').first()).toBeVisible();
    await expect(page.getByTitle('Filtros')).toHaveCount(0);
  });

  test('reloads every panel when the month changes', async ({ page }) => {
    await openDashboard(page);
    const calls = recordCalls(page, '/api/');

    await page.locator('.modern-select:visible').nth(1).click();
    await page.locator('.vs__dropdown-option').filter({ hasText: 'Marzo' }).click();

    for (const panel of PANELS) {
      await expect
        .poll(() => calls.some((url) => url.pathname.endsWith(panel)))
        .toBe(true);
    }
  });

  test('sends the chosen year to the API', async ({ page }) => {
    await openDashboard(page);

    const bodies: Record<string, unknown>[] = [];
    await page.route('**/api/kpi-data*', async (route) => {
      bodies.push(route.request().postDataJSON() as Record<string, unknown>);
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.locator('.modern-select:visible').first().click();
    await page.locator('.vs__dropdown-option').filter({ hasText: '2025' }).click();

    await expect.poll(() => bodies.some((body) => body.year === 2025)).toBe(true);
  });
});

/**
 * The dashboard on a phone. Media queries, canvas widths and bounding boxes are
 * all invisible to jsdom, so the layout contract lives here.
 */
test.describe('the dashboard on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  const withData = async (page: Page) => {
    await openDashboard(page);
    await stub(page, '/top-data', {
      top_five_expenses: [
        { name: 'Delivery', value: 4200.55 },
        { name: 'Mercado', value: 3100.2 }
      ],
      top_five_incomes: [{ name: 'Sueldo', value: 5000 }]
    });
    await stub(page, '/transaction-by-category', [
      { name: 'Comida', quantity: 3, total: '600' },
      { name: 'Transporte', quantity: 2, total: '300' },
      { name: 'Ocio', quantity: 1, total: '100' }
    ]);
    await page.goto('/dashboard');
  };

  test('keeps the KPI figures inside their cards', async ({ page }) => {
    await withData(page);

    const amount = await page.getByText('5,000.00').boundingBox();

    expect(amount).not.toBeNull();
    // Two columns at 360 px leave about 160 px per card. The amount used to be
    // large enough to push its box past the card and the viewport.
    expect(amount!.x + amount!.width).toBeLessThanOrEqual(360);
  });

  test('stacks the panels in a single column', async ({ page }) => {
    await withData(page);

    const pareto = await page.getByRole('heading', { name: 'Pareto de gastos por categoría' }).boundingBox();
    const pace = await page.getByRole('heading', { name: 'Ritmo del presupuesto' }).boundingBox();

    expect(pace!.y).toBeGreaterThan(pareto!.y);
    expect(pareto!.width).toBeGreaterThan(200);
  });

  test('gives the Pareto chart room to be a chart', async ({ page }) => {
    await withData(page);

    const canvas = await page
      .getByTestId('widget')
      .filter({ hasText: 'Pareto de gastos por categoría' })
      .locator('canvas')
      .boundingBox();

    expect(canvas!.width).toBeGreaterThan(200);
  });

  test('never makes the page scroll sideways', async ({ page }) => {
    await withData(page);

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );

    expect(overflows).toBe(false);
  });

  test('keeps a chart header from overlapping its own controls', async ({ page }) => {
    await withData(page);
    await page.getByRole('button', { name: 'Personalizar' }).click();
    await page.getByRole('button', { name: 'Mostrar Mayores movimientos' }).click();
    await page.getByRole('button', { name: 'Listo' }).click();

    const heading = page.getByRole('heading', { name: 'Mayores movimientos' });
    const toggle = heading.locator('xpath=..').getByRole('button', { name: 'Gastos' });

    const title = await heading.boundingBox();
    const control = await toggle.boundingBox();

    const overlapsHorizontally = control!.x < title!.x + title!.width
      && title!.x < control!.x + control!.width;
    const overlapsVertically = control!.y < title!.y + title!.height
      && title!.y < control!.y + control!.height;

    expect(overlapsHorizontally && overlapsVertically).toBe(false);
  });
});
