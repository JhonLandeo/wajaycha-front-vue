import { describe, it, expect, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { withSetup } from '../helpers/withSetup';
import { useFoodBudget } from '@/composables/useFoodBudget';
import type { IFoodBudget } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const budget = (over: Partial<IFoodBudget> = {}): IFoodBudget => ({
  configured: true,
  monthly_amount: 400,
  spent: 100,
  available: 300,
  is_exceeded: false,
  overspend: 0,
  shopping_day: 7,
  shopping_days_remaining: 3,
  weekly_target: 100,
  suggested_amount: 500,
  primary_category_id: 5,
  category_name: 'Alimentos',
  category_ids: [5],
  categories: [{ id: 5, name: 'Alimentos', parent_id: null, monthly_budget: 500 }],
  ...over
});

const CATEGORIES = [
  { id: 5, name: 'Alimentos', type: 'expense', parent_id: null, monthly_budget: 500 },
  { id: 8, name: 'Mercado', type: 'expense', parent_id: 5, monthly_budget: 0 },
  { id: 6, name: 'Sueldo', type: 'income', parent_id: null, monthly_budget: 0 },
  { id: 7, name: 'Transporte', type: 'expense', parent_id: null, monthly_budget: 300 }
];

const serveBudget = (body: IFoodBudget) =>
  server.use(http.get(`${API}/shopping/food-budget`, () => HttpResponse.json({ data: body })));

const mountBudget = async (onSaved = vi.fn()) => {
  const [state] = withSetup(() => useFoodBudget(onSaved));
  await flushPromises();
  return { state, onSaved };
};

describe('useFoodBudget', () => {
  it('reads the food budget on mount', async () => {
    serveBudget(budget());

    const { state } = await mountBudget();

    expect(state.budget.value?.monthly_amount).toBe(400);
    expect(state.budget.value?.category_name).toBe('Alimentos');
  });

  it('survives a failed read', async () => {
    server.use(http.get(`${API}/shopping/food-budget`, () => HttpResponse.json({}, { status: 500 })));

    const { state } = await mountBudget();

    expect(state.budget.value).toBeNull();
  });

  it('loads the full category tree and keeps only expense categories', async () => {
    serveBudget(budget());
    server.use(http.get(`${API}/all-categories*`, () => HttpResponse.json(CATEGORIES)));
    const { state } = await mountBudget();

    await state.loadCategories();

    expect(state.categories.value.map((category) => category.name)).toEqual(['Alimentos', 'Mercado', 'Transporte']);
    expect(state.categoriesError.value).toBeNull();
  });

  it('reports when the categories cannot be listed', async () => {
    serveBudget(budget());
    server.use(http.get(`${API}/all-categories*`, () => HttpResponse.json({}, { status: 500 })));
    const { state } = await mountBudget();

    await state.loadCategories();

    expect(state.categories.value).toEqual([]);
    expect(state.categoriesError.value).toBe('No pudimos cargar tus categorías.');
  });

  it('saves the amount, shopping day and scope, then refetches the plan', async () => {
    serveBudget(budget());
    const { state, onSaved } = await mountBudget();
    let sent: unknown;
    server.use(
      http.put(`${API}/shopping/food-budget`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ data: budget({ monthly_amount: 600, shopping_day: 6, category_ids: [5, 7] }) });
      })
    );

    const saved = await state.save({ monthly_amount: 600, shopping_day: 6, category_ids: [5, 7] });

    expect(saved).toBe(true);
    expect(sent).toEqual({ monthly_amount: 600, shopping_day: 6, category_ids: [5, 7] });
    expect(state.budget.value?.monthly_amount).toBe(600);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('Presupuesto de comida actualizado');
  });

  it('keeps the previous budget when the PUT fails', async () => {
    serveBudget(budget());
    const { state, onSaved } = await mountBudget();
    server.use(http.put(`${API}/shopping/food-budget`, () => HttpResponse.json({}, { status: 500 })));

    const saved = await state.save({ monthly_amount: 600, shopping_day: 6, category_ids: [5] });

    expect(saved).toBe(false);
    expect(state.budget.value?.monthly_amount).toBe(400);
    expect(onSaved).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('No pudimos guardar el presupuesto. Intenta de nuevo.');
    expect(state.saving.value).toBe(false);
  });
});
