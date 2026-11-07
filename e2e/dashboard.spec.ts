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

    await expect.poll(() => bodies.at(-1)?.year).toBe(2025);
  });
});

/**
 * The dashboard on a phone. The grid was already responsive; what was not were
 * the two donuts and one axis, and neither is visible to jsdom — one is a canvas
 * measurement, the other a layout width.
 */
test.describe('the dashboard on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  const withTopFive = async (page: Page) => {
    await signIn(page);
    await stubEmptyDashboard(page);
    await stub(page, '/kpi-data', KPIS);
    await stub(page, '/top-data', {
      top_five_expenses: [
        { name: 'Delivery', total: 4200.55 },
        { name: 'Mercado', total: 3100.2 }
      ],
      top_five_incomes: [{ name: 'Sueldo', total: 5000 }]
    });
    await page.goto('/dashboard');
  };

  /**
   * THE assertion, and the one worth measuring rather than eyeballing: the two
   * donuts used to sit in a hard `grid-cols-2`, so each got about 165 px. The
   * total is drawn INSIDE the ring's hole, so at that width the number ran over
   * the ring. Stacked, each donut card takes the full column.
   */
  test('stacks the two donuts instead of halving them', async ({ page }) => {
    await withTopFive(page);

    const expenses = page.getByRole('heading', { name: 'Top gastos' });
    const incomes = page.getByRole('heading', { name: 'Top ingresos' });

    const [a, b] = [await expenses.boundingBox(), await incomes.boundingBox()];

    // Apiladas: una empieza donde termina la otra, no al lado.
    expect(b!.y).toBeGreaterThan(a!.y + 100);
    expect(a!.width).toBeGreaterThan(200);
  });

  test('gives each donut enough room to be a donut', async ({ page }) => {
    await withTopFive(page);

    // Acotado a la tarjeta de la dona: `canvas.first()` agarraba el gráfico
    // semanal, que ocupa toda la fila y pasaba la aserción sin arreglo alguno.
    const canvas = await page
      .getByRole('heading', { name: 'Top gastos' })
      .locator('xpath=../..')
      .locator('canvas')
      .boundingBox();

    expect(canvas!.width).toBeGreaterThan(200);
  });

  /** Nothing on the dashboard may push the page sideways. */
  test('never makes the page scroll sideways', async ({ page }) => {
    await withTopFive(page);

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );

    expect(overflows).toBe(false);
  });

  /**
   * The header of a chart card carries a title and, on the weekly one, a toggle.
   * Together they overrun the card, so the row has to wrap instead of letting
   * `justify-between` stack them on top of each other.
   */
  test('wraps a chart header instead of overlapping its own controls', async ({ page }) => {
    await withTopFive(page);

    // Acotado a la tarjeta: el resumen mensual tiene su propio toggle idéntico,
    // y sin acotar el locator resuelve a dos y falla por ambigüedad.
    const heading = page.getByRole('heading', { name: 'Resumen semanal' });
    const toggle = heading.locator('xpath=..').getByRole('button', { name: 'Cantidad' });

    const title = await heading.boundingBox();
    const control = await toggle.boundingBox();

    // Envuelto: el control arranca por debajo de donde termina el título.
    expect(control!.y).toBeGreaterThanOrEqual(title!.y + title!.height);
  });
})
