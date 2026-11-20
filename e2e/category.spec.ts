import { test, expect, type Page } from '@playwright/test';
import { emptyPage, pageOf, recordCalls, refuseUndeclaredCalls, signIn, stub } from './support/api';

const CATEGORIES = [
  {
    id: 1,
    name: 'Mercado',
    type: 'expense',
    monthly_budget: 800,
    spent: 620,
    available_budget: 180,
    percentage_spent: 78,
    rule_quantity: 3
  },
  {
    id: 2,
    name: 'Sueldo',
    type: 'income',
    monthly_budget: 5000,
    spent: 5000,
    available_budget: 0,
    percentage_spent: 100,
    rule_quantity: 0
  }
];

async function openCategories(page: Page, rows: unknown[] = CATEGORIES) {
  await signIn(page);
  await stub(page, '/categories', rows.length ? pageOf(rows) : emptyPage);
  await page.goto('/category');
}

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

test.describe('the categories screen', () => {
  test('opens on the card view', async ({ page }) => {
    await openCategories(page);

    await expect(page.getByRole('heading', { name: 'Mercado' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sueldo' })).toBeVisible();
    await expect(page.getByRole('columnheader')).toHaveCount(0);
  });

  test('tells expenses apart from income', async ({ page }) => {
    await openCategories(page);

    await expect(page.getByText('Gasto', { exact: true })).toBeVisible();
    await expect(page.getByRole('main').getByText('Ingreso', { exact: true })).toBeVisible();
  });

  test('shows the budget and what is left of it, in soles', async ({ page }) => {
    await openCategories(page, [CATEGORIES[0]]);

    await expect(page.getByText('800.00')).toBeVisible();
    await expect(page.getByText('180.00')).toBeVisible();
    await expect(page.getByText('78%')).toBeVisible();
  });

  test('shows how many rules feed each category', async ({ page }) => {
    await openCategories(page, [CATEGORIES[0]]);

    await expect(page.getByText('3 REGLAS ACTIVAS')).toBeVisible();
  });

  test('says so when nothing matches', async ({ page }) => {
    await openCategories(page, []);

    await expect(page.getByText('No se encontraron categorías')).toBeVisible();
  });

  test('offers to create one', async ({ page }) => {
    await openCategories(page);

    await expect(page.getByRole('button', { name: 'Nueva' })).toBeVisible();
  });
});

test.describe('switching how the list is shown', () => {
  test('turns into a table with every column named', async ({ page }) => {
    await openCategories(page);

    await page.getByTitle('Vista de tabla').click();

    for (const column of [
      'Nombre',
      'Presupuesto',
      'Gastado',
      'Disponible',
      'Estado',
      'Reglas asignadas',
      'Acciones'
    ]) {
      await expect(page.getByRole('columnheader', { name: column })).toBeVisible();
    }
  });

  test('shows the same categories as rows', async ({ page }) => {
    await openCategories(page);

    await page.getByTitle('Vista de tabla').click();

    await expect(page.getByRole('cell', { name: 'Mercado', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Sueldo', exact: true })).toBeVisible();
  });

  test('goes back to cards', async ({ page }) => {
    await openCategories(page);
    await page.getByTitle('Vista de tabla').click();
    await expect(page.getByRole('columnheader').first()).toBeVisible();

    await page.getByTitle('Vista de tarjetas').click();

    await expect(page.getByRole('columnheader')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Mercado' })).toBeVisible();
  });

  // CHARACTERISATION — switching the layout costs a round trip. The
  // `custom-display` slot is declared with `v-if="viewMode === 'grid'"`, so
  // flipping the mode changes the slot set, the table remounts and its
  // `onMounted` fetches again. The data is identical either way; only the
  // rendering differs, so this request buys nothing. Worth fixing by rendering
  // both layouts from one already-fetched set.
  test('costs an extra request every time the layout changes', async ({ page }) => {
    await openCategories(page);
    const calls = recordCalls(page, '/categories');

    await page.getByTitle('Vista de tabla').click();
    await expect(page.getByRole('columnheader').first()).toBeVisible();

    expect(calls).toHaveLength(1);
  });
});

test.describe('searching and filtering', () => {
  test('sends what the user typed to the API', async ({ page }) => {
    await openCategories(page);
    const calls = recordCalls(page, '/categories');

    await page.getByPlaceholder('Buscar...').fill('merc');

    await expect.poll(() => calls.at(-1)?.searchParams.get('search')).toBe('merc');
  });

  test('asks for the current month on arrival', async ({ page }) => {
    const calls = recordCalls(page, '/categories');
    await openCategories(page);
    await expect(page.getByRole('heading', { name: 'Mercado' })).toBeVisible();

    const now = new Date();
    expect(calls[0].searchParams.get('month')).toBe(String(now.getMonth() + 1));
    expect(calls[0].searchParams.get('year')).toBe(String(now.getFullYear()));
  });

  test('keeps its filter drawer shut until it is asked for', async ({ page }) => {
    await openCategories(page);

    await expect(page.getByRole('heading', { name: 'Filtros de categorías' })).toBeHidden();
  });

  test('reloads for the month picked inline', async ({ page }) => {
    await openCategories(page);
    const calls = recordCalls(page, '/categories');

    await page.locator('.modern-select:visible').nth(1).click();
    await page.locator('.vs__dropdown-option').filter({ hasText: 'Marzo' }).click();

    await expect.poll(() => calls.at(-1)?.searchParams.get('month')).toBe('3');
  });
});

test.describe('removing a category', () => {
  test('asks before deleting anything', async ({ page }) => {
    await openCategories(page, [CATEGORIES[0]]);

    await page.getByTitle('Eliminar').click();

    await expect(page.getByRole('heading', { name: 'Eliminar categoría' })).toBeVisible();
    await expect(page.getByText('Esta acción eliminará la categoría permanentemente.')).toBeVisible();
  });

  test('does nothing when the confirmation is dismissed', async ({ page }) => {
    await openCategories(page, [CATEGORIES[0]]);
    let deleted = false;
    await page.route('**/api/categories/1*', (route) => {
      deleted = true;
      return route.fulfill({ status: 200, body: '{}' });
    });

    await page.getByTitle('Eliminar').click();
    await page.getByRole('button', { name: 'Cancelar' }).click();

    await expect(page.getByRole('heading', { name: 'Eliminar categoría' })).toBeHidden();
    expect(deleted).toBe(false);
  });

  test('deletes and confirms it once the user agrees', async ({ page }) => {
    await openCategories(page, [CATEGORIES[0]]);
    const removal = page.waitForRequest(
      (r) => r.url().includes('/api/categories/1') && r.method() === 'DELETE'
    );
    await page.route('**/api/categories/1*', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    );

    await page.getByTitle('Eliminar').click();
    await page.getByRole('button', { name: 'Sí, eliminar' }).click();

    await removal;
    await expect(page.getByText('Categoría eliminada correctamente')).toBeVisible();
  });
});
