import type { Page, Route } from '@playwright/test';

/**
 * Fixtures shaped the way the Laravel API serialises them, quirks included:
 * Eloquent `decimal:3` casts travel as strings and a `date` cast travels as an
 * ISO datetime at UTC midnight. A fixture tidier than the wire is how a bug
 * hides until production -- `amount` once did exactly that.
 */

export const PRODUCTS = [
  { id: 1, user_id: null, slug: 'arroz', name: 'Arroz', unit: 'kg', is_active: true },
  { id: 2, user_id: null, slug: 'pollo', name: 'Pollo', unit: 'kg', is_active: true },
  { id: 3, user_id: null, slug: 'aceite', name: 'Aceite', unit: 'l', is_active: true }
];

export const CATEGORIES = [
  { id: 5, name: 'Mercado', type: 'expense', monthly_budget: 500 },
  { id: 7, name: 'Transporte', type: 'expense', monthly_budget: 300 },
  { id: 8, name: 'Sueldo', type: 'income', monthly_budget: 0 }
];

export const freshPrice = (over: Record<string, unknown> = {}) => ({
  unit_price: 8.9,
  estimated_cost: 13.35,
  state: 'fresh',
  basis: 'measured',
  source: 'plazavea',
  source_label: 'Plaza Vea',
  period_start: '2026-10-05',
  period_end: '2026-10-05',
  attribution: 'Precio online de Plaza Vea al 05/10',
  alternatives: [],
  ...over
});

export const unknownPrice = () => ({
  unit_price: null,
  estimated_cost: null,
  state: 'unknown',
  basis: null,
  source: null,
  source_label: null,
  period_start: null,
  period_end: null,
  attribution: null,
  alternatives: []
});

export const line = (over: Record<string, unknown> = {}) => ({
  product_id: 2,
  product_name: 'Pollo',
  unit: 'kg',
  needed_quantity: 1.5,
  available_quantity: 0,
  expired_quantity: 0,
  unmatched_unit_quantity: 0,
  to_buy_quantity: 1.5,
  has_unit_mismatch: false,
  soonest_expiry_on: null,
  price: freshPrice(),
  wholesale_trend: null,
  ...over
});

export const estimate = (over: Record<string, unknown> = {}) => ({
  total: 13.35,
  priced_lines: 1,
  unpriced_lines: 0,
  is_partial: false,
  ceiling_comparison: null,
  ...over
});

export const ceiling = (over: Record<string, unknown> = {}) => ({
  category_id: 5,
  category_name: 'Mercado',
  amount: 500,
  spent: 120,
  remaining: 380,
  is_exceeded: false,
  overspend: 0,
  budget_period: 'monthly',
  window_starts_at: '2026-10-01',
  window_ends_at: '2026-10-31',
  ...over
});

export const plan = (over: Record<string, unknown> = {}) => ({
  week: { starts_on: '2026-10-05', ends_on: '2026-10-11' },
  lines: [line()],
  covered: [],
  ceiling_state: 'unlinked',
  ceiling_resolution: 'name_not_found',
  ceiling: null,
  estimate: estimate(),
  ...over
});

export const link = (over: Record<string, unknown> = {}) => ({
  ceiling_state: 'unlinked',
  resolution: 'name_not_found',
  resolved_by: null,
  category_id: null,
  category_name: null,
  amount: null,
  spent: null,
  budget_period: null,
  ...over
});

export const foodBudget = (over: Record<string, unknown> = {}) => ({
  configured: false,
  monthly_amount: null,
  spent: 0,
  available: 0,
  is_exceeded: false,
  overspend: 0,
  shopping_day: 7,
  shopping_days_remaining: 0,
  weekly_target: null,
  suggested_amount: 0,
  primary_category_id: null,
  category_name: null,
  category_ids: [],
  categories: [],
  ...over
});

export const mealPlan = (over: Record<string, unknown> = {}) => ({
  week: { starts_on: '2026-11-09', ends_on: '2026-11-15' },
  settings: {
    household_size: 2,
    meal_types: ['breakfast', 'lunch', 'dinner'],
    plan_weekdays: [1, 2, 3, 4, 5, 6, 7],
    excluded_terms: [],
    max_prep_minutes: null
  },
  entries: [],
  pending: [],
  ...over
});

export const menuSpending = (over: Record<string, unknown> = {}) => ({
  week_start: '2026-11-09',
  week_end: '2026-11-15',
  planned_cost: 220,
  actual_spent: 180,
  difference: -40,
  priced_lines: 3,
  unpriced_lines: 0,
  is_partial: false,
  weekly_target: 240,
  monthly_amount: 1000,
  monthly_spent: 280,
  available: 720,
  ...over
});

export const recipe = (over: Record<string, unknown> = {}) => ({
  id: 1,
  name: 'Arroz con pollo',
  base_servings: 2,
  meal_types: ['lunch', 'dinner'],
  prep_minutes: 40,
  instructions: null,
  is_active: true,
  is_global: true,
  ingredients: [
    { id: 1, product_id: 1, product_name: 'Arroz', quantity: 0.25, unit: 'kg', is_optional: false }
  ],
  ...over
});

export const pantryItem = (over: Record<string, unknown> = {}) => ({
  id: 1,
  user_id: 1,
  product_id: 1,
  quantity: '2.500',
  unit: 'kg',
  acquisition_source: 'purchased',
  acquired_on: '2026-10-05T00:00:00.000000Z',
  expires_on: null,
  note: null,
  product: PRODUCTS[0],
  ...over
});

export const habit = (over: Record<string, unknown> = {}) => ({
  id: 1,
  user_id: 1,
  product_id: 2,
  weekly_quantity: '1.500',
  unit: 'kg',
  is_active: true,
  product: PRODUCTS[1],
  ...over
});

const fulfil = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

/** Everything the three shopping screens ask for on load, with the given answers. */
export async function stubShopping(
  page: Page,
  answers: {
    plan?: unknown;
    link?: unknown;
    foodBudget?: unknown;
    recipes?: unknown[];
    menu?: unknown;
    menuShoppingList?: unknown;
    menuSpending?: unknown;
    leftoverSources?: unknown[];
    pantry?: unknown[];
    habits?: unknown[];
  } = {}
) {
  await page.route('**/api/shopping/products*', (route) => fulfil(route, { data: PRODUCTS }));
  await page.route('**/api/all-categories*', (route) => fulfil(route, CATEGORIES));
  await page.route('**/api/shopping/weekly-plan*', (route) => fulfil(route, { data: answers.plan ?? plan() }));
  await page.route('**/api/shopping/shopping-list*', (route) => fulfil(route, { data: answers.plan ?? plan() }));
  await page.route('**/api/shopping/grocery-budget-link*', (route) => fulfil(route, { data: answers.link ?? link() }));
  await page.route('**/api/shopping/food-budget*', (route) => fulfil(route, { data: answers.foodBudget ?? foodBudget() }));
  await page.route('**/api/shopping/recipes*', (route) => fulfil(route, { data: answers.recipes ?? [] }));
  await page.route('**/api/shopping/menu/shopping-list*', (route) => fulfil(route, { data: answers.menuShoppingList ?? plan() }));
  await page.route('**/api/shopping/menu/spending*', (route) => fulfil(route, { data: answers.menuSpending ?? menuSpending() }));
  await page.route('**/api/shopping/menu*', (route) => fulfil(route, { data: answers.menu ?? mealPlan() }));
  // Registered after the generic menu pattern so it wins: Playwright matches
  // the most recently added route first.
  await page.route('**/api/shopping/menu/leftover-sources*', (route) =>
    fulfil(route, { data: answers.leftoverSources ?? [] })
  );
  await page.route('**/api/shopping/pantry-items*', (route) => fulfil(route, { data: answers.pantry ?? [] }));
  await page.route('**/api/shopping/consumption-habits*', (route) => fulfil(route, { data: answers.habits ?? [] }));
}

export { fulfil };
