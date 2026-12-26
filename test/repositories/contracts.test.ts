import { describe, it, expect, vi, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../msw/server';
import TransactionRepository from '@/repositories/TransactionRepository';
import CategoryRepository from '@/repositories/CategoryRepository';
import ParetoClassificationRepository from '@/repositories/ParetoClassificationRepository';
import DashboardRepository from '@/repositories/DashboardRepository';
import DetailRepository from '@/repositories/DetailRepository';
import ImportRepository from '@/repositories/ImportRepository';
import TagRepository from '@/repositories/TagRepository';
import ReconciliationRepository from '@/repositories/ReconciliationRepository';
import ChannelLinkRepository from '@/repositories/ChannelLinkRepository';
import ShoppingRepository from '@/repositories/ShoppingRepository';
import IncomeSourceRepository from '@/repositories/IncomeSourceRepository';
import RecipeRepository from '@/repositories/RecipeRepository';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import RecapRepository from '@/repositories/RecapRepository';
import FinancialPlanRepository from '@/repositories/FinancialPlanRepository';

vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() })
}));

interface Seen {
  method: string;
  path: string;
  query: Record<string, string>;
  contentType: string | null;
  body: string;
}

let seen: Seen[];

/**
 * Records whatever the repositories put on the wire. These tests exist to pin
 * the contract with the Laravel API: a renamed route or a dropped parameter
 * fails here instead of in production.
 */
beforeEach(() => {
  seen = [];
  server.use(
    http.all('*', async ({ request }) => {
      const url = new URL(request.url);
      seen.push({
        method: request.method,
        path: url.pathname,
        query: Object.fromEntries(url.searchParams),
        contentType: request.headers.get('content-type'),
        body: await request.clone().text()
      });
      return HttpResponse.json({ ok: true });
    })
  );
});

const period = { year: 2026, month: 8 };

const ROUTES: [string, () => Promise<unknown>, string, string][] = [
  ['TransactionRepository.index', () => TransactionRepository.index({} as never), 'GET', '/transactions'],
  ['TransactionRepository.getSummaryByCategory', () => TransactionRepository.getSummaryByCategory({}), 'GET', '/get-summary-by-category'],
  ['TransactionRepository.show', () => TransactionRepository.show(7), 'GET', '/transactions/7'],
  ['TransactionRepository.update', () => TransactionRepository.update(7, {} as never), 'PUT', '/transactions/7'],
  ['TransactionRepository.store', () => TransactionRepository.store({}), 'POST', '/transactions'],
  ['TransactionRepository.destroy', () => TransactionRepository.destroy(7), 'DELETE', '/transactions/7'],
  ['TransactionRepository.setSplits', () => TransactionRepository.setSplits(7, [{ category_id: 1, amount: '60.00' }]), 'PUT', '/transactions/7/splits'],
  ['TransactionRepository.clearSplits', () => TransactionRepository.clearSplits(7, 2), 'DELETE', '/transactions/7/splits'],

  ['CategoryRepository.index', () => CategoryRepository.index({}), 'GET', '/categories'],
  ['CategoryRepository.all', () => CategoryRepository.all(), 'GET', '/all-categories'],
  ['CategoryRepository.store', () => CategoryRepository.store({} as never), 'POST', '/categories'],
  ['CategoryRepository.delete', () => CategoryRepository.delete(3), 'DELETE', '/categories/3'],
  ['CategoryRepository.update', () => CategoryRepository.update(3, {}), 'PUT', '/categories/3'],
  ['CategoryRepository.patchPareto', () => CategoryRepository.patchPareto(3, 2), 'PATCH', '/categories/3/pareto'],
  ['CategoryRepository.show', () => CategoryRepository.show(3), 'GET', '/categories/3'],
  ['CategoryRepository.getRules', () => CategoryRepository.getRules(3, {}), 'GET', '/categories/3/rules'],
  ['CategoryRepository.getSuggestions', () => CategoryRepository.getSuggestions(3, {}), 'GET', '/categories/3/suggestions'],
  ['CategoryRepository.syncRule', () => CategoryRepository.syncRule(3, {}), 'POST', '/categories/3/sync'],

  ['ParetoClassificationRepository.index', () => ParetoClassificationRepository.index(), 'GET', '/pareto-classification'],
  ['ParetoClassificationRepository.all', () => ParetoClassificationRepository.all(), 'GET', '/all-pareto-classification'],
  ['ParetoClassificationRepository.store', () => ParetoClassificationRepository.store({} as never), 'POST', '/pareto-classification'],
  ['ParetoClassificationRepository.delete', () => ParetoClassificationRepository.delete(2), 'DELETE', '/pareto-classification/2'],
  ['ParetoClassificationRepository.update', () => ParetoClassificationRepository.update(2, {}), 'PUT', '/pareto-classification/2'],
  ['ParetoClassificationRepository.show', () => ParetoClassificationRepository.show(2), 'GET', '/pareto-classification/2'],
  ['ParetoClassificationRepository.categories', () => ParetoClassificationRepository.categories(2), 'GET', '/pareto-classification/2/categories'],

  ['DashboardRepository.getKpiData', () => DashboardRepository.getKpiData(period as never), 'POST', '/kpi-data'],
  ['DashboardRepository.getTopData', () => DashboardRepository.getTopData(period as never), 'POST', '/top-data'],
  ['DashboardRepository.getMonthlyData', () => DashboardRepository.getMonthlyData(period as never), 'POST', '/monthly-data'],
  ['DashboardRepository.getTransactionByCategory', () => DashboardRepository.getTransactionByCategory(period as never), 'POST', '/transaction-by-category'],
  ['DashboardRepository.getPaceData', () => DashboardRepository.getPaceData(period as never), 'POST', '/pace-data'],

  ['DetailRepository.index', () => DetailRepository.index({}), 'GET', '/details'],
  ['DetailRepository.update', () => DetailRepository.update(4, {}), 'PUT', '/details/4'],
  ['DetailRepository.store', () => DetailRepository.store({}), 'POST', '/details'],
  ['DetailRepository.updateDetailForName', () => DetailRepository.updateDetailForName({} as never), 'POST', '/update-detail-for-name'],

  ['ImportRepository.index', () => ImportRepository.index({}), 'GET', '/imports'],
  ['ImportRepository.getBank', () => ImportRepository.getBank(), 'GET', '/get-bank'],
  ['ImportRepository.getService', () => ImportRepository.getService(), 'GET', '/get-service'],
  ['ImportRepository.download', () => ImportRepository.download(9), 'GET', '/imports/9/download'],

  ['TagRepository.index', () => TagRepository.index(), 'GET', '/tags'],

  // Faltaban: `useChannelLink` mockea el repositorio, asi que sus rutas no las
  // ejercitaba nadie y un renombre en la API no rompia ningun test.
  ['ChannelLinkRepository.issue', () => ChannelLinkRepository.issue(), 'POST', '/channel-link-token'],
  ['ChannelLinkRepository.identities', () => ChannelLinkRepository.identities(), 'GET', '/channel-identities'],

  ['ReconciliationRepository.pending', () => ReconciliationRepository.pending(), 'GET', '/reconciliation-candidates'],
  ['ReconciliationRepository.confirm', () => ReconciliationRepository.confirm(4), 'POST', '/reconciliation-candidates/4/confirm'],
  ['ReconciliationRepository.reject', () => ReconciliationRepository.reject(4), 'POST', '/reconciliation-candidates/4/reject'],
  ['ReconciliationRepository.autoMerged', () => ReconciliationRepository.autoMerged(), 'GET', '/reconciliation-candidates/auto-merged'],
  ['ReconciliationRepository.undo', () => ReconciliationRepository.undo(4), 'POST', '/reconciliation-candidates/4/undo'],

  ['ShoppingRepository.products', () => ShoppingRepository.products(), 'GET', '/shopping/products'],
  ['ShoppingRepository.storeProduct', () => ShoppingRepository.storeProduct({ name: 'Quinua', unit: 'kg' }), 'POST', '/shopping/products'],
  ['ShoppingRepository.pantryItems', () => ShoppingRepository.pantryItems(), 'GET', '/shopping/pantry-items'],
  ['ShoppingRepository.storePantryItem', () => ShoppingRepository.storePantryItem({} as never), 'POST', '/shopping/pantry-items'],
  ['ShoppingRepository.updatePantryItem', () => ShoppingRepository.updatePantryItem(6, {} as never), 'PUT', '/shopping/pantry-items/6'],
  ['ShoppingRepository.deletePantryItem', () => ShoppingRepository.deletePantryItem(6), 'DELETE', '/shopping/pantry-items/6'],
  ['ShoppingRepository.habits', () => ShoppingRepository.habits(), 'GET', '/shopping/consumption-habits'],
  ['ShoppingRepository.storeHabit', () => ShoppingRepository.storeHabit({} as never), 'POST', '/shopping/consumption-habits'],
  ['ShoppingRepository.updateHabit', () => ShoppingRepository.updateHabit(8, {} as never), 'PUT', '/shopping/consumption-habits/8'],
  ['ShoppingRepository.deleteHabit', () => ShoppingRepository.deleteHabit(8), 'DELETE', '/shopping/consumption-habits/8'],
  ['ShoppingRepository.foodBudget', () => ShoppingRepository.foodBudget(), 'GET', '/shopping/food-budget'],
  ['ShoppingRepository.updateFoodBudget', () => ShoppingRepository.updateFoodBudget({ monthly_amount: 400, shopping_day: 7, category_ids: [5] }), 'PUT', '/shopping/food-budget'],
  ['ShoppingRepository.groceryBudgetLink', () => ShoppingRepository.groceryBudgetLink(), 'GET', '/shopping/grocery-budget-link'],
  ['ShoppingRepository.updateGroceryBudgetLink', () => ShoppingRepository.updateGroceryBudgetLink(12), 'PUT', '/shopping/grocery-budget-link'],
  ['ShoppingRepository.weeklyPlan', () => ShoppingRepository.weeklyPlan(), 'GET', '/shopping/weekly-plan'],
  ['ShoppingRepository.shoppingList', () => ShoppingRepository.shoppingList('2026-11-09', 'menu,habits'), 'GET', '/shopping/shopping-list'],
  ['ShoppingRepository.setShoppingListCheck', () => ShoppingRepository.setShoppingListCheck('2026-11-09', 2, true), 'PATCH', '/shopping/shopping-list/checks'],
  ['RecipeRepository.index', () => RecipeRepository.index(), 'GET', '/shopping/recipes'],
  ['RecipeRepository.store', () => RecipeRepository.store({} as never), 'POST', '/shopping/recipes'],
  ['RecipeRepository.draft', () => RecipeRepository.draft('algo con pollo'), 'POST', '/shopping/recipes/draft'],
  ['RecipeRepository.update', () => RecipeRepository.update(3, {} as never), 'PUT', '/shopping/recipes/3'],
  ['RecipeRepository.remove', () => RecipeRepository.remove(3), 'DELETE', '/shopping/recipes/3'],
  ['MealPlanRepository.show', () => MealPlanRepository.show('2026-11-09'), 'GET', '/shopping/menu'],
  ['MealPlanRepository.updateSettings', () => MealPlanRepository.updateSettings({ household_size: 2, meal_types: ['lunch'], plan_weekdays: [1], max_prep_minutes: null }), 'PUT', '/shopping/menu/settings'],
  ['MealPlanRepository.saveEntry', () => MealPlanRepository.saveEntry({ plan_date: '2026-11-09', meal_type: 'lunch', kind: 'free', servings: 0 }), 'PUT', '/shopping/menu/entries'],
  ['MealPlanRepository.removeEntry', () => MealPlanRepository.removeEntry(3), 'DELETE', '/shopping/menu/entries/3'],
  ['MealPlanRepository.reprogramEntry', () => MealPlanRepository.reprogramEntry(3), 'POST', '/shopping/menu/entries/3/reprogram'],
  ['MealPlanRepository.leftoverSources', () => MealPlanRepository.leftoverSources('2026-11-09', 'lunch'), 'GET', '/shopping/menu/leftover-sources'],
  ['MealPlanRepository.leftoverSourcesWithEntry', () => MealPlanRepository.leftoverSources('2026-11-09', 'dinner', 4), 'GET', '/shopping/menu/leftover-sources'],
  ['MealPlanRepository.shoppingList', () => MealPlanRepository.shoppingList('2026-11-09'), 'GET', '/shopping/menu/shopping-list'],
  ['MealPlanRepository.suggest', () => MealPlanRepository.suggest('2026-11-09'), 'POST', '/shopping/menu/suggest'],
  ['MealPlanRepository.previewSuggestion', () => MealPlanRepository.previewSuggestion('2026-11-09'), 'POST', '/shopping/menu/suggest/preview'],
  ['MealPlanRepository.applySuggestion', () => MealPlanRepository.applySuggestion('2026-11-09', []), 'POST', '/shopping/menu/suggest/apply'],
  ['MealPlanRepository.clearWeek', () => MealPlanRepository.clearWeek('2026-11-09'), 'DELETE', '/shopping/menu'],
  ['MealPlanRepository.clearDay', () => MealPlanRepository.clearDay('2026-11-09'), 'DELETE', '/shopping/menu/day'],
  ['MealPlanRepository.updateStatus', () => MealPlanRepository.updateStatus(3, 'cooked'), 'PATCH', '/shopping/menu/entries/3/status'],
  ['MealPlanRepository.spending', () => MealPlanRepository.spending('2026-11-09'), 'GET', '/shopping/menu/spending'],
  ['MealPlanRepository.chatHistory', () => MealPlanRepository.chatHistory('2026-11-09'), 'GET', '/shopping/menu/chat'],
  ['MealPlanRepository.sendChat', () => MealPlanRepository.sendChat('2026-11-09', 'hola'), 'POST', '/shopping/menu/chat'],
  ['MealPlanRepository.applyChat', () => MealPlanRepository.applyChat('2026-11-09', []), 'POST', '/shopping/menu/chat/apply'],

  ['IncomeSourceRepository.index', () => IncomeSourceRepository.index(), 'GET', '/income-sources'],
  ['IncomeSourceRepository.store', () => IncomeSourceRepository.store({ name: 'Sueldo', kind: 'salary', amount: 3416, effective_from: '2026-01' }), 'POST', '/income-sources'],
  ['IncomeSourceRepository.update', () => IncomeSourceRepository.update(4, { name: 'Sueldo', kind: 'salary' }), 'PUT', '/income-sources/4'],
  ['IncomeSourceRepository.addVersion', () => IncomeSourceRepository.addVersion(4, { amount: 4000, effective_from: '2026-06' }), 'POST', '/income-sources/4/versions'],
  ['IncomeSourceRepository.close', () => IncomeSourceRepository.close(4, { effective_to: '2026-12' }), 'POST', '/income-sources/4/close'],
  ['IncomeSourceRepository.remove', () => IncomeSourceRepository.remove(4), 'DELETE', '/income-sources/4'],

  // Recap y plan financiero llegaron despues que este contrato: sin estas
  // filas, un rename de ruta no rompia ningun test y el coverage de
  // `src/repositories/**` (100%) lo detectaba recien al fallar el umbral.
  ['RecapRepository.index', () => RecapRepository.index(), 'GET', '/recap'],
  ['RecapRepository.show', () => RecapRepository.show(2026), 'GET', '/recap/2026'],
  ['FinancialPlanRepository.show', () => FinancialPlanRepository.show(), 'GET', '/financial-plan'],
  ['FinancialPlanRepository.update', () => FinancialPlanRepository.update({} as never), 'PUT', '/financial-plan']
];

describe('repository routes', () => {
  it.each(ROUTES)('%s calls %s %s', async (_label, call, method, path) => {
    await call();

    expect(seen).toHaveLength(1);
    expect(seen[0].method).toBe(method);
    expect(seen[0].path).toBe(path);
  });
});

describe('request payloads', () => {
  it('sends pagination and filters as query parameters', async () => {
    await TransactionRepository.index({
      per_page: 25,
      page: 2,
      search: 'plaza vea'
    } as never);

    expect(seen[0].query).toMatchObject({
      per_page: '25',
      page: '2',
      search: 'plaza vea'
    });
  });

  it('omits null filters rather than sending the literal string "null"', async () => {
    await TransactionRepository.index({
      per_page: 10,
      page: 1,
      type: null,
      category: null
    } as never);

    expect(seen[0].query).not.toHaveProperty('type');
    expect(seen[0].query).not.toHaveProperty('category');
  });

  it('sends booleans the filters rely on in a form Laravel can read', async () => {
    await TransactionRepository.index({
      per_page: 10,
      page: 1,
      recurring: true,
      weekend: false
    } as never);

    expect(seen[0].query.recurring).toBe('true');
    expect(seen[0].query.weekend).toBe('false');
  });

  it('sends the split lines exactly as the API expects', async () => {
    await TransactionRepository.setSplits(7, [
      { category_id: 1, amount: '60.00' },
      { category_id: 2, amount: '40.00' }
    ]);

    expect(JSON.parse(seen[0].body)).toEqual({
      splits: [
        { category_id: 1, amount: '60.00' },
        { category_id: 2, amount: '40.00' }
      ]
    });
  });

  it('sends the category chosen when clearing a split', async () => {
    await TransactionRepository.clearSplits(7, 2);

    expect(JSON.parse(seen[0].body)).toEqual({ category_id: 2 });
  });

  it('sends an explicit null when clearing a split without a category', async () => {
    await TransactionRepository.clearSplits(7);

    expect(JSON.parse(seen[0].body)).toEqual({ category_id: null });
  });

  it('names the pareto foreign key exactly as the API expects', async () => {
    await CategoryRepository.patchPareto(3, 2);

    expect(JSON.parse(seen[0].body)).toEqual({ pareto_classification_id: 2 });
  });

  it('can detach a category from its pareto class with an explicit null', async () => {
    await CategoryRepository.patchPareto(3, null);

    expect(JSON.parse(seen[0].body)).toEqual({ pareto_classification_id: null });
  });

  it('sends the dashboard period in the request body, not the query string', async () => {
    await DashboardRepository.getKpiData(period as never);

    expect(seen[0].query).toEqual({});
    expect(JSON.parse(seen[0].body)).toEqual(period);
  });

  it('flattens the detail params into the request body', async () => {
    await DetailRepository.updateDetailForName({ name: 'Rappi', detail_id: 4 } as never);

    expect(JSON.parse(seen[0].body)).toEqual({ name: 'Rappi', detail_id: 4 });
  });

  it('sends the food budget amount, shopping day and category scope', async () => {
    await ShoppingRepository.updateFoodBudget({ monthly_amount: 400, shopping_day: 7, category_ids: [5, 7] });

    expect(JSON.parse(seen[0].body)).toEqual({ monthly_amount: 400, shopping_day: 7, category_ids: [5, 7] });
  });

  it('pins the legacy grocery ceiling to a category by id, in the body', async () => {
    await ShoppingRepository.updateGroceryBudgetLink(12);

    expect(JSON.parse(seen[0].body)).toEqual({ category_id: 12 });
  });

  it('sends a pantry item exactly as the form built it', async () => {
    const item = {
      product_id: 3,
      quantity: 2.5,
      unit: 'kg',
      acquisition_source: 'gift',
      expires_on: null
    } as const;

    await ShoppingRepository.storePantryItem(item);

    expect(JSON.parse(seen[0].body)).toEqual(item);
  });

  it('sends a habit with the product unit the API will compare it to', async () => {
    await ShoppingRepository.storeHabit({ product_id: 3, weekly_quantity: 1.5, unit: 'kg' });

    expect(JSON.parse(seen[0].body)).toEqual({ product_id: 3, weekly_quantity: 1.5, unit: 'kg' });
  });
});

/**
 * KNOWN GAP — the multipart BODY is deliberately not asserted here.
 *
 * Axios hands the FormData to the transport intact (verified separately), but
 * MSW intercepts XHR under jsdom and the FormData reaches the handler already
 * stringified to "[object FormData]" with a text/plain content type. Switching
 * this client to the fetch adapter fails too: jsdom's AbortSignal is not the
 * one undici expects.
 *
 * So the assertions below cover the route only. On this side of the wire, that
 * the file actually arrives is NOT covered yet — the backend's own Feature tests
 * for the import endpoints are the only thing checking it today. A Playwright
 * spec driving a real upload is where that gap belongs.
 */
describe('file uploads', () => {
  /**
   * A plain field, deliberately not a `File`.
   *
   * A jsdom `File` is a Blob-backed stream, and under Node 20 reading it back
   * through MSW's interceptor never completes: both cases below timed out at
   * exactly 5000 ms on every CI run since 2026-08-15, while the whole file ran
   * in 2.5 s locally on Node 24. Identical every time, not flaky — the
   * signature of a deadlock, not of a slow runner, which is why raising the
   * timeout would only have made it hang for longer.
   *
   * Nothing is lost. These two cases pin a ROUTE: that the repository posts to
   * `/imports` and to `/import-yape`. Neither the filename nor the media type
   * is asserted, and axios sets the multipart content type from the FormData
   * itself either way. Upload mechanics, if they ever need covering, belong in
   * a case that actually looks at them.
   */
  const csv = () => {
    const form = new FormData();
    form.append('file', 'a,b');
    return form;
  };

  it('uploads a bank statement to the imports endpoint', async () => {
    await ImportRepository.store(csv());

    expect(seen[0].method).toBe('POST');
    expect(seen[0].path).toBe('/imports');
  });

  it('uploads a Yape export to its own endpoint', async () => {
    await ImportRepository.storeYape(csv());

    expect(seen[0].method).toBe('POST');
    expect(seen[0].path).toBe('/import-yape');
  });
});
