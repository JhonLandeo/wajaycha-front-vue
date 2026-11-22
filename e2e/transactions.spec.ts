import { test, expect, type Page } from '@playwright/test';
import { emptyPage, pageOf, recordCalls, refuseUndeclaredCalls, signIn, stub } from './support/api';

const CATEGORIES = [
  { id: 1, name: 'Mercado' },
  { id: 2, name: 'Transporte' }
];

const MOVEMENTS = [
  {
    id: 11,
    name: 'Plaza Vea',
    detail_name: 'Plaza Vea',
    amount: 120.5,
    date_operation: '2026-08-01',
    type_transaction: 'expense',
    category: { id: 1 },
    category_id: 1,
    source_type: 'bank',
    is_manual: false
  },
  {
    id: 12,
    name: 'Sueldo',
    detail_name: 'Sueldo',
    amount: 5000,
    date_operation: '2026-08-02',
    type_transaction: 'income',
    category: { id: null },
    category_id: null,
    source_type: 'bank',
    is_manual: true
  }
];

async function openTransactions(page: Page, rows: unknown[] = MOVEMENTS) {
  await signIn(page);
  await stub(page, '/all-categories', CATEGORIES);
  await stub(page, '/tags', []);
  await stub(page, '/transactions', rows.length ? pageOf(rows) : emptyPage);
  await page.goto('/transaction');
}

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

test.describe('the movements screen', () => {
  test('lists the movements the API returned', async ({ page }) => {
    await openTransactions(page);

    await expect(page.getByRole('cell', { name: 'Plaza Vea' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Sueldo' })).toBeVisible();
  });

  test('names every column', async ({ page }) => {
    await openTransactions(page);

    for (const column of ['Nombre', 'Monto', 'Fecha de operación', 'Tipo', 'Categoría', 'Acciones']) {
      await expect(page.getByRole('columnheader', { name: column })).toBeVisible();
    }
  });

  test('says so when the period has no movements', async ({ page }) => {
    await openTransactions(page, []);

    await expect(page.getByText('No hay datos disponibles.')).toBeVisible();
  });

  test('offers to add a movement by hand', async ({ page }) => {
    await openTransactions(page);

    await expect(page.getByRole('button', { name: 'Nueva' })).toBeVisible();
  });

  test('only offers to delete the movements the user created', async ({ page }) => {
    await openTransactions(page);

    // Only the manual one carries the delete action; an imported movement must not.
    await expect(page.getByRole('button', { name: 'Eliminar transacción' })).toHaveCount(1);
  });
});

test.describe('searching', () => {
  test('sends what the user typed to the API', async ({ page }) => {
    await openTransactions(page);
    const calls = recordCalls(page, '/transactions');

    await page.getByPlaceholder('Buscar transacción...').fill('plaza');

    await expect.poll(() => calls.at(-1)?.searchParams.get('search')).toBe('plaza');
  });

  // CHARACTERISATION — the filter watcher is not debounced, so the table refetches
  // on every keystroke. Typing a five-letter word costs five round trips. Worth
  // fixing with a debounce; pinned here so the cost is visible rather than assumed.
  test('asks the API again on every single keystroke', async ({ page }) => {
    await openTransactions(page);
    const calls = recordCalls(page, '/transactions');

    await page.getByPlaceholder('Buscar transacción...').pressSequentially('plaza', { delay: 60 });

    await expect.poll(() => calls.length).toBeGreaterThanOrEqual(5);
  });
});

test.describe('the filter drawer', () => {
  const closeButton = (page: Page) =>
    page
      .getByRole('heading', { name: 'Filtros de transacciones' })
      .locator('xpath=following-sibling::button');

  // The switch input is `sr-only` and the styled div sits on top of it, so the
  // only clickable target is the label — which is also how a real user flips it.
  const toggle = (page: Page, label: string) =>
    page.locator('label').filter({ hasText: label });

  // Los filtros inline también usan `.modern-select`; esto acota al drawer
  // abierto para no tocar los que quedan detrás de la cortina.
  const filterDrawer = (page: Page) =>
    page.getByRole('heading', { name: 'Filtros de transacciones' }).locator('xpath=../..');

  test('stays out of the way until it is asked for', async ({ page }) => {
    await openTransactions(page);

    await expect(page.getByRole('heading', { name: 'Filtros de transacciones' })).toBeHidden();
  });

  test('opens on demand', async ({ page }) => {
    await openTransactions(page);

    await page.getByRole('button', { name: 'Mostrar filtros' }).click();

    await expect(page.getByRole('heading', { name: 'Filtros de transacciones' })).toBeVisible();
  });

  test('offers every field a movement can be filtered by', async ({ page }) => {
    await openTransactions(page);

    await page.getByRole('button', { name: 'Mostrar filtros' }).click();

    await expect(page.getByText('Periodo')).toBeVisible();
    await expect(page.getByText('Monto mínimo')).toBeVisible();
    await expect(filterDrawer(page).locator('.modern-select').first()).toBeVisible();
    await expect(filterDrawer(page).getByText('Todos los tipos')).toBeVisible();
  });

  test('narrows the list to one kind of movement', async ({ page }) => {
    await openTransactions(page);
    await page.getByRole('button', { name: 'Mostrar filtros' }).click();
    const calls = recordCalls(page, '/transactions');

    await filterDrawer(page).locator('.modern-select').first().click();
    await page.locator('.vs__dropdown-option').filter({ hasText: 'Gasto' }).click();

    await expect.poll(() => calls.at(-1)?.searchParams.get('type')).toBe('expense');
  });

  test('asks only for recurring movements when the switch is flipped', async ({ page }) => {
    await openTransactions(page);
    await page.getByRole('button', { name: 'Mostrar filtros' }).click();
    const calls = recordCalls(page, '/transactions');

    await toggle(page, 'Recurrentes').click();

    await expect.poll(() => calls.at(-1)?.searchParams.get('recurring')).toBe('true');
  });

  test('adds the expand column while recurring movements are shown', async ({ page }) => {
    await openTransactions(page);
    const columnsBefore = await page.getByRole('columnheader').count();

    await page.getByRole('button', { name: 'Mostrar filtros' }).click();
    await toggle(page, 'Recurrentes').click();

    await expect(page.getByRole('columnheader')).toHaveCount(columnsBefore + 1);
  });

  test('closes from its own close button', async ({ page }) => {
    await openTransactions(page);
    await page.getByRole('button', { name: 'Mostrar filtros' }).click();
    const drawer = page.getByRole('heading', { name: 'Filtros de transacciones' });
    await expect(drawer).toBeVisible();

    await closeButton(page).click();

    await expect(drawer).toBeHidden();
  });

  // The backdrop covers the page precisely so the drawer behaves like a modal:
  // the toggle button underneath it is unreachable until the drawer is dismissed.
  test('closes when the page behind it is clicked', async ({ page }) => {
    await openTransactions(page);
    await page.getByRole('button', { name: 'Mostrar filtros' }).click();
    const drawer = page.getByRole('heading', { name: 'Filtros de transacciones' });
    await expect(drawer).toBeVisible();

    await page.mouse.click(10, 400);

    await expect(drawer).toBeHidden();
  });

  test('locks the page behind it while open', async ({ page }) => {
    await openTransactions(page);

    await page.getByRole('button', { name: 'Mostrar filtros' }).click();

    await expect
      .poll(() => page.evaluate(() => document.body.style.overflow))
      .toBe('hidden');
  });
});

/**
 * The table on a phone. Like the sidebar, none of this is visible to jsdom: it
 * never lays out a column, never resolves a media query, never overflows a box.
 *
 * The movements table carries six columns. On 360 px `w-full` alone squeezed
 * every one of them until the padding outweighed the text — unreadable by
 * arithmetic rather than by design.
 */
test.describe('the movements table on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  /**
   * THE assertion, and the one that took two attempts to get right.
   *
   * "The table is wider than its box" proves nothing: six columns of content
   * already overflow 360 px whether or not anything was fixed. What `min-w-max`
   * actually changes is WRAPPING — without it a long merchant name folds into
   * four stacked lines inside a squeezed column, which is what made the table
   * unreadable. So the measurement is the cell's HEIGHT: one line, not four.
   */
  /**
   * Los dos casos que vivian aca —el nombre largo que no se envuelve y el
   * scroll lateral para llegar a las columnas del fondo— median la mitigacion
   * de una tabla de seis columnas metida en 360 px. Abajo de `md` ya no hay
   * tabla: hay una lista, y su equivalente esta en el describe `on a phone`.
   * La tabla sigue viva desde `md`, donde entra sin comprimirse.
   */

  /** Nothing may push the PAGE sideways — only the table's own box scrolls. */
  test('never makes the page itself scroll sideways', async ({ page }) => {
    await openTransactions(page);

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );

    expect(overflows).toBe(false);
  });

  /**
   * The numbered list reaches fifteen 36 px buttons: 540 px of row inside 360.
   * A phone gets the position instead, and the arrows still reach every page.
   */
  test('replaces the page list with the position it is at', async ({ page }) => {
    await signIn(page);
    await stub(page, '/all-categories', CATEGORIES);
    await stub(page, '/tags', []);
    await stub(page, '/transactions', pageOf(MOVEMENTS, { total: 200, last_page: 20, to: 10 }));
    await page.goto('/transaction');

    const pager = page.getByRole('navigation', { name: 'Table navigation' });

    await expect(pager.getByText('1 / 20')).toBeVisible();
    await expect(pager.getByRole('button', { name: '15' })).toBeHidden();

    const box = await pager.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(360);
  });
})

/**
 * En la base `amount` es siempre positivo (6287 gastos, minimo 0.00) y el
 * backend no le cambia el signo: lo que distingue un gasto de un ingreso es
 * `type_transaction`. La fixture decia `-120.5` y por eso nadie noto que la
 * columna pintaba de verde hasta los gastos.
 */
test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('shows a list of rows instead of a table', async ({ page }) => {
    await openTransactions(page);

    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Plaza Vea, / })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Sueldo, / })).toBeVisible();
  });

  test('keeps the amount on screen instead of behind a sideways scroll', async ({ page }) => {
    await openTransactions(page);

    const row = page.getByRole('button', { name: /^Plaza Vea, / });
    const box = await row.boundingBox();

    expect(box).not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(360);
  });

  test('signs an expense negative and an income positive', async ({ page }) => {
    await openTransactions(page);

    await expect(page.getByRole('button', { name: /^Plaza Vea, -S\/\s?120\.50/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Sueldo, \+S\/\s?5,000\.00/ })).toBeVisible();
  });

  test('says so when the period has no movements', async ({ page }) => {
    await openTransactions(page, []);

    await expect(page.getByText('No hay datos disponibles.')).toBeVisible();
  });

  /**
   * `truncate` y no `break-words`. Un nombre de comercio largo envuelto en
   * cuatro renglones convierte una fila de 56 px en una de 120 y arruina lo
   * unico que la lista aporta sobre la tarjeta: poder recorrerla. El nombre
   * completo sigue estando en el titulo de la hoja de acciones.
   */
  test('truncates a long merchant name instead of wrapping it', async ({ page }) => {
    const long = 'SUPERMERCADOS PERUANOS SA PLAZA VEA HIGUERETA';
    await openTransactions(page, [{ ...MOVEMENTS[0], name: long, detail_name: long }]);

    // No se cuentan los rectangulos de un `Range` como en la tabla vieja: con
    // `white-space: nowrap` mas `overflow: hidden` el texto ES una sola linea
    // pero Chromium devuelve un rectangulo por fragmento recortado, y salen
    // dos. Lo que se mide es lo que se ve: un solo alto de linea, y contenido
    // que desborda la caja en vez de bajar a otro renglon.
    const name = page.getByText(long, { exact: true });
    const shape = await name.evaluate((node) => {
      const element = node as HTMLElement;
      return {
        height: element.getBoundingClientRect().height,
        lineHeight: parseFloat(getComputedStyle(element).lineHeight),
        clipped: element.scrollWidth > element.clientWidth
      };
    });

    expect(shape.clipped).toBe(true);
    expect(shape.height).toBeLessThan(shape.lineHeight * 1.5);
  });

  test('opens the actions sheet when a row is tapped', async ({ page }) => {
    await openTransactions(page);

    await page.getByRole('button', { name: /^Plaza Vea, / }).click();

    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('heading', { name: 'Plaza Vea' })).toBeVisible();
  });

  test('only offers edit and delete on a movement the user created', async ({ page }) => {
    await openTransactions(page);

    await page.getByRole('button', { name: /^Plaza Vea, / }).click();
    const sheet = page.getByRole('dialog');
    await expect(page.getByText(/vino de tu banco/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Eliminar movimiento' })).toHaveCount(0);

    await sheet.getByRole('button', { name: 'Cerrar', exact: true }).click();

    await page.getByRole('button', { name: /^Sueldo, / }).click();
    await expect(page.getByRole('button', { name: 'Editar movimiento' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Eliminar movimiento' })).toBeVisible();
  });

  test('the phone back button closes the sheet instead of leaving the screen', async ({ page }) => {
    await openTransactions(page);

    await page.getByRole('button', { name: /^Plaza Vea, / }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.goBack();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/transaction/);
  });
});

test.describe('splitting a movement', () => {
  const expenseDetail = {
    ...MOVEMENTS[0],
    detail_id: 7,
    message: null,
    splits: []
  };

  test('saves two categories whose amounts add up to the movement', async ({ page }) => {
    await openTransactions(page);
    await stub(page, '/transactions/11', expenseDetail);
    await stub(page, '/transactions/11/splits', expenseDetail);

    await page.getByRole('button', { name: 'Dividir movimiento' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Dividir movimiento' })).toBeVisible();
    await expect(dialog.getByText('Total del movimiento')).toBeVisible();

    const amounts = dialog.getByRole('spinbutton');
    await amounts.nth(0).fill('100.50');
    await amounts.nth(1).fill('20.00');

    await dialog.locator('.modern-select').nth(1).click();
    await page.locator('.vs__dropdown-option').filter({ hasText: 'Transporte' }).click();

    await expect(dialog.getByText('El reparto cuadra con el total')).toBeVisible();

    const put = page.waitForRequest(
      (request) => request.method() === 'PUT' && request.url().includes('/transactions/11/splits')
    );

    await dialog.getByRole('button', { name: 'Guardar reparto' }).click();
    const request = await put;

    expect(request.postDataJSON()).toEqual({
      splits: [
        { category_id: 1, amount: '100.50' },
        { category_id: 2, amount: '20.00' }
      ]
    });

    await expect(dialog).toBeHidden();
  });
});
