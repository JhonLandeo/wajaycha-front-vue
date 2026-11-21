import { test, expect, type Page } from '@playwright/test';
import { recordCalls, refuseUndeclaredCalls, signIn } from './support/api';
import {
  CATEGORIES,
  PRODUCTS,
  ceiling,
  estimate,
  freshPrice,
  fulfil,
  habit,
  line,
  foodBudget,
  mealPlan,
  pantryItem,
  plan,
  recipe,
  stubShopping,
  unknownPrice
} from './support/shopping';

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
  await signIn(page);
});

/** The text of the list, for the assertions about what must NOT be on screen. */
const mainText = (page: Page) => page.locator('main, #app').first().innerText();

test.describe('plan: price presentation', () => {
  test('shows a fresh price with its attribution and no warning', async ({ page }) => {
    await stubShopping(page);
    await page.goto('/shopping/plan');

    await expect(page.getByText('Comprar 1.5 kg')).toBeVisible();
    await expect(page.getByText('S/ 13.35', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('S/ 8.90 / kg')).toBeVisible();
    await expect(page.getByText('Precio online de Plaza Vea al 05/10')).toBeVisible();
    await expect(page.getByText(/Precio del/)).toHaveCount(0);
  });

  test('says "sin precio" for an unknown price and never prints S/ 0', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        lines: [line({ price: unknownPrice() })],
        estimate: estimate({ total: null, priced_lines: 0, unpriced_lines: 1, is_partial: true })
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByText('sin precio')).toBeVisible();
    await expect(page.getByText('sin estimado')).toBeVisible();
    expect(await mainText(page)).not.toMatch(/S\/ 0/);
  });

  test('warns with the date when the price is stale', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        lines: [line({ price: freshPrice({ state: 'stale', period_end: '2026-09-20', attribution: 'Precio online de Plaza Vea al 20/09' }) })]
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByText(/Precio del 20\/09/)).toBeVisible();
    await expect(page.getByText('Precio online de Plaza Vea al 20/09')).toBeVisible();
  });

  test('marks an equivalence price with "~"', async ({ page }) => {
    await stubShopping(page, { plan: plan({ lines: [line({ price: freshPrice({ basis: 'equivalence' }) })] }) });
    await page.goto('/shopping/plan');

    await expect(page.getByText('~S/ 8.90 / kg')).toBeVisible();
  });

  test('shows wholesale only as a "mayorista" chip', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        lines: [line({
          price: unknownPrice(),
          wholesale_trend: { direction: 'up', change_pct: 10, source: 'emmsa', as_of: '2026-10-07' }
        })],
        estimate: estimate({ total: null, priced_lines: 0, unpriced_lines: 1, is_partial: true })
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByText('mayorista ▲ 10%')).toBeVisible();
    await expect(page.getByText('sin precio')).toBeVisible();
  });

  test('labels a partial total with the number of lines left out', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        lines: [line(), line({ product_id: 9, product_name: 'Quinua', price: unknownPrice() })],
        estimate: estimate({ total: 13.35, priced_lines: 1, unpriced_lines: 1, is_partial: true })
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByLabel('Estimado de la compra')).toContainText('S/ 13.35');
    await expect(page.getByLabel('Estimado de la compra')).toContainText('parcial: faltan 1 sin precio');
  });

  test('renders like phase 1 when the backend sends no price fields at all', async ({ page }) => {
    const old = plan();
    delete (old as Record<string, unknown>).estimate;
    old.lines = [{
      product_id: 2, product_name: 'Pollo', unit: 'kg', needed_quantity: 1.5, available_quantity: 0,
      expired_quantity: 0, unmatched_unit_quantity: 0, to_buy_quantity: 1.5, has_unit_mismatch: false,
      soonest_expiry_on: null
    }] as never;
    await stubShopping(page, { plan: old });
    await page.goto('/shopping/plan');

    await expect(page.getByText('Comprar 1.5 kg')).toBeVisible();
    await expect(page.getByText('sin precio')).toHaveCount(0);
    await expect(page.getByText('Total estimado')).toHaveCount(0);
  });

  test('keeps the covered products collapsed until tapped', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        covered: [{ product_id: 1, product_name: 'Arroz', unit: 'kg', needed_quantity: 1, available_quantity: 2.5 }]
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByText('Tienes 2.5 kg de 1 kg')).toHaveCount(0);
    await page.getByRole('button', { name: /Cubierto \(1\)/ }).click();
    await expect(page.getByText('Tienes 2.5 kg de 1 kg')).toBeVisible();
  });

  test('offers to declare habits when there are none', async ({ page }) => {
    await stubShopping(page, { plan: plan({ lines: [], covered: [], estimate: estimate({ total: 0, priced_lines: 0 }) }) });
    await page.goto('/shopping/plan');

    await page.getByRole('link', { name: 'Declarar hábitos' }).click();

    await expect(page).toHaveURL(/\/shopping\/habitos$/);
  });

  test('offers a retry when the plan cannot load', async ({ page }) => {
    await stubShopping(page);
    let fail = true;
    await page.route('**/api/shopping/shopping-list*', (route) =>
      fail ? fulfil(route, { message: 'Server Error' }, 500) : fulfil(route, { data: plan() })
    );
    await page.goto('/shopping/plan');

    await expect(page.getByText('No pudimos calcular la compra.')).toBeVisible();
    fail = false;
    await page.getByRole('button', { name: 'Reintentar' }).click();

    await expect(page.getByText('Comprar 1.5 kg')).toBeVisible();
  });
});

test.describe('plan: ceiling states', () => {
  test('unlinked invites to pick a category, and picking one saves it and shows the new state', async ({ page }) => {
    await stubShopping(page);
    let putBody: unknown = null;
    let linked = false;
    await page.route('**/api/shopping/shopping-list*', (route) =>
      fulfil(route, {
        data: linked
          ? plan({
              ceiling_state: 'set', ceiling_resolution: null, ceiling: ceiling({ category_id: 7, category_name: 'Transporte' }),
              estimate: estimate({ ceiling_comparison: { remaining: 380, remaining_after_estimate: 366.65, would_exceed: false } })
            })
          : plan()
      })
    );
    await page.route('**/api/shopping/food-budget*', async (route) => {
      if (route.request().method() === 'PUT') {
        putBody = route.request().postDataJSON();
        linked = true;
        return fulfil(route, { data: foodBudget({ configured: true, monthly_amount: 300, category_ids: [7], category_name: 'Transporte' }) });
      }
      return fulfil(route, { data: foodBudget() });
    });
    await page.goto('/shopping/plan');

    await page.getByRole('button', { name: 'Elegir categoría' }).click();
    const sheet = page.getByRole('dialog', { name: 'Presupuesto de comida' });
    await expect(sheet.getByRole('checkbox', { name: 'Transporte' })).toBeVisible();
    await expect(sheet.getByRole('checkbox', { name: 'Sueldo' })).toHaveCount(0);
    await sheet.getByRole('checkbox', { name: 'Transporte' }).click();
    await sheet.getByRole('button', { name: 'Guardar presupuesto' }).click();

    await expect(sheet).toHaveCount(0);
    await expect(page.getByText('Te quedan S/ 380.00')).toBeVisible();
    expect(putBody).toEqual({ monthly_amount: 300, shopping_day: 7, category_ids: [7] });
  });

  test('keeps the sheet open when saving the category fails', async ({ page }) => {
    await stubShopping(page);
    await page.route('**/api/shopping/food-budget*', (route) =>
      route.request().method() === 'PUT' ? fulfil(route, { message: 'x' }, 500) : fulfil(route, { data: foodBudget() })
    );
    await page.goto('/shopping/plan');

    await page.getByRole('button', { name: 'Elegir categoría' }).click();
    await page.getByRole('checkbox', { name: 'Mercado' }).click();
    await page.getByRole('button', { name: 'Guardar presupuesto' }).click();

    await expect(page.getByText('No pudimos guardar el presupuesto. Intenta de nuevo.')).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Presupuesto de comida' })).toBeVisible();
  });

  test('unbudgeted explains the missing budget, with no S/ 0', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({ ceiling_state: 'unbudgeted', ceiling_resolution: null }),
      foodBudget: foodBudget({ configured: true, monthly_amount: 0, category_name: 'Mercado', category_ids: [5], categories: [{ id: 5, name: 'Mercado', parent_id: null, monthly_budget: 0 }] })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByText('Mercado no tiene un presupuesto')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cambiar categoría' })).toBeVisible();
    expect(await mainText(page)).not.toMatch(/S\/ 0/);
  });

  test('set shows the bar and what is left after the purchase', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        ceiling_state: 'set', ceiling_resolution: null, ceiling: ceiling(),
        estimate: estimate({ ceiling_comparison: { remaining: 380, remaining_after_estimate: 366.65, would_exceed: false } })
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByRole('progressbar', { name: 'Gastado del techo' })).toHaveAttribute('aria-valuenow', '24');
    await expect(page.getByText('queda S/ 366.65 después de la compra')).toBeVisible();
  });

  test('set warns when the estimate would exceed the ceiling', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        ceiling_state: 'set', ceiling_resolution: null, ceiling: ceiling({ remaining: 10 }),
        estimate: estimate({ ceiling_comparison: { remaining: 10, remaining_after_estimate: -3.35, would_exceed: true } })
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByText('superaría el techo por S/ 3.35')).toBeVisible();
  });

  test('set labels the comparison as a lower bound when the estimate is partial', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        lines: [line(), line({ product_id: 9, product_name: 'Quinua', price: unknownPrice() })],
        ceiling_state: 'set', ceiling_resolution: null, ceiling: ceiling(),
        estimate: estimate({
          priced_lines: 1, unpriced_lines: 1, is_partial: true,
          ceiling_comparison: { remaining: 380, remaining_after_estimate: 366.65, would_exceed: false }
        })
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByLabel('Techo de compras')).toContainText('queda S/ 366.65 después de la compra');
    await expect(page.getByLabel('Techo de compras')).toContainText('parcial: faltan 1 sin precio');
  });

  test('an overspent ceiling states the overspend and still lists the lines', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        ceiling_state: 'set', ceiling_resolution: null,
        ceiling: ceiling({ spent: 560, remaining: -60, is_exceeded: true, overspend: 60 })
      })
    });
    await page.goto('/shopping/plan');

    await expect(page.getByText('Superaste el techo por S/ 60.00')).toBeVisible();
    await expect(page.getByText('Comprar 1.5 kg')).toBeVisible();
  });
});

test.describe('home: hoy', () => {
  const menuDate = '2026-11-09';

  const plannedEntry = (over: Record<string, unknown>) => ({
    id: 1,
    plan_date: menuDate,
    meal_type: 'breakfast',
    meal_type_label: 'Desayuno',
    kind: 'recipe',
    kind_label: 'Receta',
    status: 'planned',
    status_label: 'Pendiente',
    recipe_id: 1,
    recipe: { id: 1, name: 'Pan con palta' },
    drink_recipe_id: null,
    drink_recipe: null,
    servings: 2,
    cook_servings: 2,
    leftover_of_entry_id: null,
    leftover_from: null,
    notes: null,
    ...over
  });

  test('shows the three meals, the next one as the primary action, and marks it cooked', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-09T12:00:00-05:00'));

    const breakfast = plannedEntry({ id: 1, meal_type: 'breakfast', meal_type_label: 'Desayuno' });
    const lunch = plannedEntry({
      id: 2,
      meal_type: 'lunch',
      meal_type_label: 'Almuerzo',
      recipe: { id: 2, name: 'Arroz con pollo' }
    });
    const changes: { status: string }[] = [];

    await stubShopping(page, {
      menu: mealPlan({
        week: { starts_on: menuDate, ends_on: '2026-11-15' },
        entries: [breakfast, lunch]
      })
    });
    await page.route('**/api/shopping/menu/entries/*/status', (route) => {
      const body = route.request().postDataJSON() as { status: string };
      changes.push(body);
      const labels: Record<string, string> = {
        planned: 'Pendiente',
        cooked: 'Cociné',
        leftover: 'Comí sobras',
        ate_out: 'Comí fuera',
        skipped: 'No cociné'
      };
      return fulfil(route, {
        data: { ...lunch, status: body.status, status_label: labels[body.status] ?? 'Pendiente' }
      });
    });

    await page.goto('/shopping');

    await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();
    await expect(page.getByText(/Desayuno/)).toBeVisible();
    await expect(page.getByText(/Almuerzo/)).toBeVisible();
    await expect(page.getByText(/Cena/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Arroz con pollo' })).toBeVisible();
    await expect(page.getByText('Compra del menú')).toBeVisible();
    await expect(page.getByText('Compra por hábitos')).toBeVisible();

    await page.getByRole('button', { name: 'Cociné' }).first().click();

    await expect(page.getByRole('heading', { name: 'Sin planificar' })).toBeVisible();
    await expect(page.getByText('Arroz con pollo actualizado.')).toBeVisible();

    await page.getByRole('button', { name: 'Deshacer' }).click();

    await expect(page.getByRole('heading', { name: 'Arroz con pollo' })).toBeVisible();
    expect(changes).toEqual([{ status: 'cooked' }, { status: 'planned' }]);
  });

  test('the overflow changes a meal to an exception', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-09T12:00:00-05:00'));
    const lunch = plannedEntry({
      id: 2,
      meal_type: 'lunch',
      meal_type_label: 'Almuerzo',
      recipe: { id: 2, name: 'Arroz con pollo' }
    });
    const changes: { status: string }[] = [];

    await stubShopping(page, {
      menu: mealPlan({
        week: { starts_on: menuDate, ends_on: '2026-11-15' },
        entries: [lunch]
      })
    });
    await page.route('**/api/shopping/menu/entries/*/status', (route) => {
      const body = route.request().postDataJSON() as { status: string };
      changes.push(body);
      return fulfil(route, { data: { ...lunch, status: body.status, status_label: 'Comí fuera' } });
    });

    await page.goto('/shopping');
    await page.getByRole('button', { name: 'Más estados' }).first().click();

    const sheet = page.getByRole('dialog', { name: /Estado de Arroz con pollo/ });
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: 'Comí fuera' }).click();

    await expect(page.getByText('Comí fuera')).toBeVisible();
    expect(changes).toEqual([{ status: 'ate_out' }]);
  });

  test('the week strip jumps to another day of the same week', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-09T12:00:00-05:00'));
    const lunch = plannedEntry({
      id: 1,
      plan_date: '2026-11-10',
      meal_type: 'lunch',
      meal_type_label: 'Almuerzo',
      recipe: { id: 2, name: 'Sopa ligera' }
    });

    await stubShopping(page, {
      menu: mealPlan({
        week: { starts_on: menuDate, ends_on: '2026-11-15' },
        entries: [lunch]
      })
    });

    await page.goto('/shopping');
    await expect(page.getByText('Esta semana')).toBeVisible();

    await page.getByRole('link', { name: /M 10/ }).click();

    await expect(page).toHaveURL(/\/shopping\/today\?date=2026-11-10/);
    await expect(page.getByRole('heading', { name: 'Martes' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sopa ligera' })).toBeVisible();
  });

  test('the primary Agregar opens the menu with that meal ready to edit', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-09T12:00:00-05:00'));
    await stubShopping(page, {
      menu: mealPlan({ week: { starts_on: menuDate, ends_on: '2026-11-15' } }),
      recipes: []
    });

    await page.goto('/shopping');
    await page.getByRole('button', { name: 'Agregar' }).first().click();

    await expect(page).toHaveURL(/\/shopping\/menu\?/);
    await expect(page.getByRole('dialog', { name: /Almuerzo/ })).toBeVisible();
  });

  test('shows an error for the day and keeps the shopping card when the menu fails', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-09T12:00:00-05:00'));
    await stubShopping(page);

    let fail = true;
    await page.route(/\/api\/shopping\/menu\?/, (route) =>
      fail
        ? fulfil(route, { message: 'Server Error' }, 500)
        : fulfil(route, { data: mealPlan({ week: { starts_on: menuDate, ends_on: '2026-11-15' } }) })
    );

    await page.goto('/shopping');

    await expect(page.getByText('No pudimos cargar tu día.')).toBeVisible();
    await expect(page.getByText('Compra del menú')).toBeVisible();

    fail = false;
    await page.getByRole('button', { name: 'Reintentar' }).click();

    await expect(page.getByText('Sin planificar').first()).toBeVisible();
  });
});

test.describe('navigation', () => {
  test('the home links to the food sections and habits leaves the pantry', async ({ page }) => {
    await stubShopping(page);
    await page.goto('/shopping');

    await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();

    await page.getByRole('link', { name: 'Cocina', exact: true }).click();
    await expect(page).toHaveURL(/\/shopping\/recetario$/);

    await page.getByRole('link', { name: 'Despensa', exact: true }).click();
    await expect(page).toHaveURL(/\/shopping\/despensa$/);

    await page.getByRole('link', { name: 'Hábitos', exact: true }).click();
    await expect(page).toHaveURL(/\/shopping\/habitos$/);
  });
});

test.describe('compra', () => {
  test('checks a product, persists the mark and updates the cart', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-10-05T12:00:00-05:00'));
    let patched: unknown = null;

    await stubShopping(page);
    await page.route('**/api/shopping/shopping-list/checks', (route) => {
      patched = route.request().postDataJSON();
      return fulfil(route, { data: { product_id: 2, checked: true } });
    });

    await page.goto('/shopping/compra');

    const check = page.getByRole('checkbox', { name: 'Marcar Pollo' });
    await expect(check).not.toBeChecked();

    await check.check();

    await expect(check).toBeChecked();
    await expect(page.getByText('Llevas 1 de 1 productos')).toBeVisible();
    expect(patched).toEqual({ week_start: '2026-10-05', product_id: 2, checked: true });
  });
});

test.describe('pantry', () => {
  test('lists the items and marks the expired one', async ({ page }) => {
    await stubShopping(page, {
      pantry: [
        pantryItem(),
        pantryItem({ id: 2, product_id: 3, product: PRODUCTS[2], unit: 'l', quantity: '1.000', expires_on: '2020-01-01T00:00:00.000000Z' })
      ]
    });
    await page.goto('/shopping/despensa');

    await expect(page.getByText('2.5 kg · Comprado')).toBeVisible();
    await expect(page.getByText('vencido')).toBeVisible();
    await expect(page.getByText('Venció el 01/01')).toBeVisible();
  });

  test('filters by name without asking the API again', async ({ page }) => {
    await stubShopping(page, {
      pantry: [
        pantryItem(),
        pantryItem({ id: 2, product_id: 3, product: PRODUCTS[2], unit: 'l', quantity: '1.000' })
      ]
    });
    const calls = recordCalls(page, '/shopping/pantry-items');
    await page.goto('/shopping/despensa');
    await expect(page.getByText('2.5 kg · Comprado')).toBeVisible();
    const before = calls.length;

    await page.getByRole('searchbox', { name: 'Buscar en tu despensa' }).fill('aceite');

    await expect(page.getByText('Arroz')).toHaveCount(0);
    await expect(page.getByText('1 l · Comprado')).toBeVisible();
    expect(calls.length).toBe(before);
  });

  test('adds an item: picks a product, saves, and the list refreshes', async ({ page }) => {
    let items: unknown[] = [];
    await stubShopping(page);
    let posted: unknown = null;
    await page.route('**/api/shopping/pantry-items*', (route) => {
      if (route.request().method() === 'POST') {
        posted = route.request().postDataJSON();
        items = [pantryItem({ id: 5, quantity: '2.500' })];
        return fulfil(route, { data: pantryItem({ id: 5 }) }, 201);
      }
      return fulfil(route, { data: items });
    });
    await page.goto('/shopping/despensa');

    await page.getByRole('button', { name: 'Agregar mi primer producto' }).click();
    // The dialog's name follows the step ("Elegir producto" while picking), so it is
    // located by role alone once the form has more than one step.
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Agregar a la despensa');
    await dialog.getByRole('button', { name: 'Elegir producto' }).click();
    await dialog.getByRole('searchbox', { name: 'Buscar producto' }).fill('arr');
    await expect(dialog.getByRole('button', { name: /Pollo/ })).toHaveCount(0);
    await dialog.getByRole('button', { name: /Arroz/ }).click();
    await dialog.getByLabel('Cantidad (kg)').fill('2.5');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('2.5 kg · Comprado')).toBeVisible();
    expect(posted).toEqual({ product_id: 1, quantity: 2.5, unit: 'kg', acquisition_source: 'purchased', expires_on: null });
  });

  test('refuses an empty quantity without calling the API', async ({ page }) => {
    await stubShopping(page);
    let posts = 0;
    await page.route('**/api/shopping/pantry-items*', (route) => {
      if (route.request().method() === 'POST') posts += 1;
      return fulfil(route, { data: [] });
    });
    await page.goto('/shopping/despensa');

    await page.getByRole('button', { name: 'Agregar mi primer producto' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Elegir producto' }).click();
    await dialog.getByRole('button', { name: /Arroz/ }).click();
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog.getByText('Ingresa una cantidad mayor que 0.')).toBeVisible();
    expect(posts).toBe(0);
  });

  test('shows the API unit error under the field and keeps the form open', async ({ page }) => {
    await stubShopping(page);
    await page.route('**/api/shopping/pantry-items*', (route) =>
      route.request().method() === 'POST'
        ? fulfil(route, { message: 'x', errors: { unit: ['La unidad no coincide con la unidad canonica del producto.'] } }, 422)
        : fulfil(route, { data: [] })
    );
    await page.goto('/shopping/despensa');

    await page.getByRole('button', { name: 'Agregar mi primer producto' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Elegir producto' }).click();
    await dialog.getByRole('button', { name: /Arroz/ }).click();
    await dialog.getByLabel('Cantidad (kg)').fill('2');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog.getByText('La unidad no coincide con la unidad canonica del producto.')).toBeVisible();
  });

  test('deletes an item only after confirming in the sheet', async ({ page }) => {
    let items: unknown[] = [pantryItem()];
    await stubShopping(page);
    let deletes = 0;
    await page.route('**/api/shopping/pantry-items*', (route) => fulfil(route, { data: items }));
    await page.route('**/api/shopping/pantry-items/*', (route) => {
      deletes += 1;
      items = [];
      return fulfil(route, { status: 'deleted' });
    });
    await page.goto('/shopping/despensa');

    await page.getByRole('button', { name: 'Eliminar Arroz' }).click();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    expect(deletes).toBe(0);
    await expect(page.getByText('2.5 kg · Comprado')).toBeVisible();

    await page.getByRole('button', { name: 'Eliminar Arroz' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click();

    await expect(page.getByText('Tu despensa está vacía')).toBeVisible();
    expect(deletes).toBe(1);
  });

  test('creates a product of its own from the picker', async ({ page }) => {
    await stubShopping(page);
    let created: unknown = null;
    await page.route('**/api/shopping/products*', (route) => {
      if (route.request().method() === 'POST') {
        created = route.request().postDataJSON();
        return fulfil(route, { data: { id: 99, user_id: 1, slug: null, name: 'Quinua', unit: 'kg', is_active: true } }, 201);
      }
      return fulfil(route, { data: PRODUCTS });
    });
    await page.goto('/shopping/despensa');

    await page.getByRole('button', { name: 'Agregar mi primer producto' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Elegir producto' }).click();
    await dialog.getByRole('searchbox', { name: 'Buscar producto' }).fill('quinua');
    await expect(dialog.getByText('No encontramos «quinua» en el catálogo.')).toBeVisible();
    await dialog.getByRole('button', { name: 'Crear mío' }).click();
    await dialog.getByRole('button', { name: 'Crear', exact: true }).click();

    await expect(dialog.getByRole('button', { name: 'Cambiar producto: Quinua' })).toBeVisible();
    expect(created).toEqual({ name: 'quinua', unit: 'kg' });
  });
});

test.describe('recipes', () => {
  test('searches by name or ingredient without asking the API again', async ({ page }) => {
    await stubShopping(page, {
      recipes: [
        recipe({ id: 1, name: 'Arroz con verduras' }),
        recipe({
          id: 2,
          name: 'Sopa ligera',
          ingredients: [
            { id: 2, product_id: 2, product_name: 'Pollo', quantity: 0.5, unit: 'kg', is_optional: false }
          ]
        })
      ]
    });
    const calls = recordCalls(page, '/shopping/recipes');
    await page.goto('/shopping/recetario');
    await expect(page.getByText('Arroz con verduras')).toBeVisible();
    await expect(page.getByRole('img', { name: /Arroz con verduras/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Más acciones' })).toHaveCount(2);
    const before = calls.length;

    await page.getByRole('searchbox', { name: 'Buscar' }).fill('pollo');

    await expect(page.getByText('Arroz con verduras')).toHaveCount(0);
    await expect(page.getByText('Sopa ligera')).toBeVisible();
    expect(calls.length).toBe(before);
  });
});

test.describe('habits', () => {
  test('adds a habit whose unit is the product unit and cannot be edited', async ({ page }) => {
    let habits: unknown[] = [];
    await stubShopping(page);
    let posted: unknown = null;
    await page.route('**/api/shopping/consumption-habits*', (route) => {
      if (route.request().method() === 'POST') {
        posted = route.request().postDataJSON();
        habits = [habit()];
        return fulfil(route, { data: habit() }, 201);
      }
      return fulfil(route, { data: habits });
    });
    await page.goto('/shopping/habitos');

    await page.getByRole('button', { name: 'Declarar mi primer hábito' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Declarar hábito');
    await dialog.getByRole('button', { name: 'Elegir producto' }).click();
    await dialog.getByRole('button', { name: /Pollo/ }).click();
    await expect(dialog.getByLabel('Unidad')).toHaveValue('kg');
    await expect(dialog.getByLabel('Unidad')).not.toBeEditable();
    await dialog.getByLabel('Cantidad por semana').fill('1.5');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('1.5 kg por semana')).toBeVisible();
    expect(posted).toEqual({ product_id: 2, weekly_quantity: 1.5, unit: 'kg' });
  });

  test('refuses a quantity of zero without calling the API', async ({ page }) => {
    await stubShopping(page);
    let posts = 0;
    await page.route('**/api/shopping/consumption-habits*', (route) => {
      if (route.request().method() === 'POST') posts += 1;
      return fulfil(route, { data: [] });
    });
    await page.goto('/shopping/habitos');

    await page.getByRole('button', { name: 'Declarar mi primer hábito' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Elegir producto' }).click();
    await dialog.getByRole('button', { name: /Pollo/ }).click();
    await dialog.getByLabel('Cantidad por semana').fill('0');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog.getByText('Ingresa una cantidad mayor que 0.')).toBeVisible();
    expect(posts).toBe(0);
  });

  test('deletes a habit after confirming', async ({ page }) => {
    let habits: unknown[] = [habit()];
    await stubShopping(page);
    await page.route('**/api/shopping/consumption-habits*', (route) => fulfil(route, { data: habits }));
    await page.route('**/api/shopping/consumption-habits/*', (route) => {
      habits = [];
      return fulfil(route, { status: 'deleted' });
    });
    await page.goto('/shopping/habitos');

    await page.getByRole('button', { name: 'Eliminar Pollo' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click();

    await expect(page.getByText('Aún no declaraste hábitos')).toBeVisible();
  });
});

test.describe('at 360px', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  const LONG = 'Pechuga de pollo deshuesada sin piel de granja orgánica certificada, bandeja familiar';

  test('a plan with long names does not scroll sideways', async ({ page }) => {
    await stubShopping(page, {
      plan: plan({
        lines: [
          line({ product_name: LONG, price: freshPrice({ attribution: 'Precio online de Plaza Vea al 05/10 con un texto un poco largo' }) }),
          line({ product_id: 3, product_name: LONG + ' 2', price: unknownPrice() })
        ],
        ceiling_state: 'set', ceiling_resolution: null, ceiling: ceiling({ category_name: 'Mercado y víveres del hogar de la semana' }),
        estimate: estimate({
          priced_lines: 1, unpriced_lines: 1, is_partial: true,
          ceiling_comparison: { remaining: 380, remaining_after_estimate: 366.65, would_exceed: false }
        })
      })
    });
    await page.goto('/shopping/plan');
    await expect(page.getByText('Total estimado')).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

    expect(overflow).toBe(0);
  });

  test('the category choice is a bottom sheet, not a full screen', async ({ page }) => {
    await stubShopping(page);
    await page.goto('/shopping/plan');

    await page.getByRole('button', { name: 'Elegir categoría' }).click();
    const box = await page.getByRole('dialog', { name: 'Presupuesto de comida' }).boundingBox();

    expect(box).not.toBeNull();
    expect(box!.width).toBeCloseTo(360, 0);
    // Anchored to the bottom, and short enough to leave the page behind visible.
    expect(box!.y + box!.height).toBeCloseTo(740, 0);
    expect(box!.y).toBeGreaterThan(50);
  });

  test('the pantry form fills the whole screen', async ({ page }) => {
    await stubShopping(page);
    await page.goto('/shopping/despensa');

    await page.getByRole('button', { name: 'Agregar mi primer producto' }).click();
    const box = await page.getByRole('dialog', { name: 'Agregar a la despensa' }).boundingBox();

    expect(box).not.toBeNull();
    expect(box!.x).toBeCloseTo(0, 0);
    expect(box!.y).toBeCloseTo(0, 0);
    expect(box!.width).toBeCloseTo(360, 0);
    expect(box!.height).toBeCloseTo(740, 0);
  });

  test('confirming a delete is a bottom sheet', async ({ page }) => {
    await stubShopping(page, { pantry: [pantryItem()] });
    await page.goto('/shopping/despensa');

    await page.getByRole('button', { name: 'Eliminar Arroz' }).click();
    const box = await page.getByRole('dialog').boundingBox();

    expect(box).not.toBeNull();
    expect(box!.y + box!.height).toBeCloseTo(740, 0);
    expect(box!.y).toBeGreaterThan(50);
  });

  test('the pantry and habit lists do not scroll sideways', async ({ page }) => {
    await stubShopping(page, {
      pantry: [pantryItem({ product: { ...PRODUCTS[0], name: LONG }, expires_on: '2020-01-01T00:00:00.000000Z' })],
      habits: [habit({ product: { ...PRODUCTS[1], name: LONG } })]
    });

    for (const path of ['/shopping/despensa', '/shopping/habitos']) {
      await page.goto(path);
      await expect(page.getByText(LONG)).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBe(0);
    }
  });

  test('the category list excludes income categories', async ({ page }) => {
    await stubShopping(page);
    await page.goto('/shopping/plan');

    await page.getByRole('button', { name: 'Elegir categoría' }).click();

    const names = CATEGORIES.filter((c) => c.type === 'expense').map((c) => c.name);
    for (const name of names) {
      await expect(page.getByRole('checkbox', { name })).toBeVisible();
    }
    await expect(page.getByRole('checkbox', { name: 'Sueldo' })).toHaveCount(0);
  });
});
