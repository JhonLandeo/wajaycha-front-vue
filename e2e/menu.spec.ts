import { test, expect } from '@playwright/test';
import { refuseUndeclaredCalls, signIn } from './support/api';
import { mealPlan, recipe, stubShopping } from './support/shopping';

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
