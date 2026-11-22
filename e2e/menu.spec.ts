import { test, expect } from '@playwright/test';
import { refuseUndeclaredCalls, signIn } from './support/api';
import { fulfil, mealPlan, recipe, stubShopping } from './support/shopping';

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
  await signIn(page);
});

test('cambia el plato de un menú guardado y la hoja sigue abierta', async ({ page }) => {
  const main = recipe({ id: 1, name: 'Arroz con pollo', course: 'main', meal_types: ['lunch'], origin: 'catalog' });
  const other = recipe({ id: 2, name: 'Sopa ligera', course: 'main', meal_types: ['lunch'], origin: 'catalog' });
  const summary = (r: ReturnType<typeof recipe>) => ({ ...r, ingredients: r.ingredients });
  const entry = {
    id: 10, plan_date: '2026-11-09', meal_type: 'lunch', meal_type_label: 'Almuerzo', kind: 'recipe', kind_label: 'Receta',
    status: 'planned', status_label: 'Pendiente', recipe_id: 1, recipe: summary(main), drink_recipe_id: null, drink_recipe: null,
    servings: 2, cook_servings: 2, leftover_of_entry_id: null, leftover_from: null, nutrition: undefined, notes: null
  };

  await stubShopping(page, {
    recipes: [main, other],
    menu: mealPlan({
      settings: { household_size: 2, meal_types: ['lunch'], plan_weekdays: [1, 2, 3, 4, 5, 6, 7], excluded_terms: [], max_prep_minutes: null },
      entries: [entry]
    })
  });

  await page.goto('/shopping/menu');
  await page.getByRole('button', { name: /Arroz con pollo/ }).first().click();

  const sheet = page.getByRole('dialog').filter({ hasText: 'Almuerzo' });
  await sheet.getByRole('button', { name: /Arroz con pollo/ }).click();
  await page.getByRole('dialog', { name: 'Elegir plato' }).getByRole('button', { name: /Sopa ligera/ }).click();

  await expect(sheet.getByRole('button', { name: /Sopa ligera/ })).toBeVisible();
  await sheet.getByRole('button', { name: 'Guardar comida' }).click();
  await expect(page.getByRole('button', { name: /Sopa ligera/ }).first()).toBeVisible();
});

test('keeps the primary actions visible and the rest behind Más acciones', async ({ page }) => {
  await stubShopping(page);
  await page.goto('/shopping/menu');

  await expect(page.getByRole('button', { name: 'Sugerir semana' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver compra' })).toBeVisible();

  await page.getByRole('button', { name: 'Más acciones' }).click();

  const sheet = page.getByRole('dialog', { name: 'Más acciones' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Presupuesto de comida' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Compra por hábitos' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Vaciar semana' })).toBeVisible();
});

test('sugiere y previsualiza sin guardar', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-10T12:00:00-05:00'));
  await stubShopping(page);
  await page.route('**/api/shopping/menu/suggest/preview*', (route) =>
    fulfil(route, { data: mealPlan(), source: 'ai' })
  );

  await page.goto('/shopping/menu');
  await page.getByRole('button', { name: 'Sugerir semana' }).click();

  await expect(page.getByRole('dialog', { name: 'Previsualizar semana' })).toBeVisible();
  await expect(page.getByText(/comidas cambian/)).toBeVisible();
});

test('muestra el nombre completo del plato cuando la vista previa lo trunca', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-10T12:00:00-05:00'));
  const longName = 'Pollo al horno con papas doradas y ensalada fresca de la casa';
  const dish = recipe({ id: 1, name: longName, course: 'main', meal_types: ['lunch'], origin: 'catalog' });
  const entry = {
    id: 10, plan_date: '2026-11-10', meal_type: 'lunch', meal_type_label: 'Almuerzo', kind: 'recipe', kind_label: 'Receta',
    status: 'planned', status_label: 'Pendiente', recipe_id: 1, recipe: dish, drink_recipe_id: null, drink_recipe: null,
    servings: 2, cook_servings: 2, leftover_of_entry_id: null, leftover_from: null, nutrition: undefined, notes: null
  };
  const preview = mealPlan({ entries: [entry] });

  await stubShopping(page);
  await page.route('**/api/shopping/menu/suggest/preview*', (route) =>
    fulfil(route, { data: preview, source: 'ai' })
  );

  await page.goto('/shopping/menu');
  await page.getByRole('button', { name: 'Sugerir semana' }).click();

  const sheet = page.getByRole('dialog', { name: 'Previsualizar semana' });
  const name = sheet.getByText(longName, { exact: true }).first();
  await expect(name).toHaveClass(/truncate/);

  await name.hover();

  const tooltip = page.locator('body > div[style*="position: absolute"][style*="visibility: visible"]');
  await expect(tooltip).toHaveText(longName);
});

test('reprograma una comida pendiente desde el menú', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-10T12:00:00-05:00'));
  const pendingEntry = {
    id: 90,
    plan_date: '2026-11-09',
    meal_type: 'lunch',
    meal_type_label: 'Almuerzo',
    kind: 'recipe',
    kind_label: 'Receta',
    status: 'skipped',
    status_label: 'No cociné',
    recipe_id: 1,
    recipe: recipe({ id: 1, name: 'Arroz con pollo', meal_types: ['lunch'] }),
    drink_recipe_id: null,
    drink_recipe: null,
    servings: 2,
    cook_servings: 2,
    leftover_of_entry_id: null,
    leftover_from: null,
    nutrition: undefined,
    notes: null
  };

  await stubShopping(page, { menu: mealPlan({ pending: [pendingEntry] }) });

  let reprogramCalls = 0;
  await page.route('**/api/shopping/menu/entries/*/reprogram', (route) => {
    reprogramCalls++;
    return fulfil(route, {
      data: {
        ...pendingEntry,
        id: 91,
        plan_date: '2026-11-12',
        status: 'planned',
        status_label: 'Pendiente',
        rescheduled_from: {
          id: pendingEntry.id,
          plan_date: pendingEntry.plan_date,
          meal_type: 'lunch',
          recipe_name: pendingEntry.recipe.name
        }
      }
    });
  });

  await page.goto('/shopping/menu');

  await expect(page.getByText('Pendientes')).toBeVisible();
  await page.getByRole('button', { name: 'Reprogramar' }).click();

  await expect.poll(() => reprogramCalls).toBe(1);
  await expect(page.getByText(/quedó programada para el/)).toBeVisible();
});

test('abre el presupuesto desde Más acciones', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-10T12:00:00-05:00'));
  await stubShopping(page);
  await page.goto('/shopping/menu');

  await page.getByRole('button', { name: 'Más acciones' }).click();
  await page.getByRole('button', { name: 'Presupuesto de comida' }).click();
  await expect(page.getByRole('dialog', { name: 'Presupuesto de comida' })).toBeVisible();
});

test('vacía la semana desde Más acciones', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-10T12:00:00-05:00'));
  await stubShopping(page);
  await page.goto('/shopping/menu');

  await page.getByRole('button', { name: 'Más acciones' }).click();
  await page.getByRole('button', { name: 'Vaciar semana' }).click();
  await expect(page.getByRole('dialog', { name: /Vaciar la semana/ })).toBeVisible();
});
