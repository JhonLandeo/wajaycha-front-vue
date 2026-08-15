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
    amount: -120.5,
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
    await expect(page.locator('select')).toBeVisible();
  });

  test('narrows the list to one kind of movement', async ({ page }) => {
    await openTransactions(page);
    await page.getByRole('button', { name: 'Mostrar filtros' }).click();
    const calls = recordCalls(page, '/transactions');

    await page.locator('select').selectOption('expense');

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
