import { describe, it, expect, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { withSetup } from '../helpers/withSetup';
import { useGroceryBudgetLink } from '@/composables/useGroceryBudgetLink';
import type { IGroceryBudgetLink } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const link = (over: Partial<IGroceryBudgetLink> = {}): IGroceryBudgetLink => ({
  ceiling_state: 'unbudgeted',
  resolution: null,
  resolved_by: 'manual',
  category_id: 5,
  category_name: 'Mercado',
  amount: null,
  spent: null,
  budget_period: 'monthly',
  ...over
});

const CATEGORIES = [
  { id: 5, name: 'Mercado', type: 'expense', monthly_budget: 0 },
  { id: 6, name: 'Sueldo', type: 'income', monthly_budget: 0 },
  { id: 7, name: 'Transporte', type: 'expense', monthly_budget: 300 }
];

const serveLink = (body: IGroceryBudgetLink) =>
  server.use(http.get(`${API}/shopping/grocery-budget-link`, () => HttpResponse.json({ data: body })));
const serveCategories = () =>
  server.use(http.get(`${API}/all-categories`, () => HttpResponse.json(CATEGORIES)));

const mountLink = async (onSaved = vi.fn()) => {
  const [state] = withSetup(() => useGroceryBudgetLink(onSaved));
  await flushPromises();
  return { state, onSaved };
};

describe('useGroceryBudgetLink', () => {
  it('reads the current link on mount so the strip can name the category', async () => {
    serveLink(link());

    const { state } = await mountLink();

    expect(state.link.value?.category_name).toBe('Mercado');
  });

  it('survives a failed read: not knowing the link never blocks choosing one', async () => {
    server.use(http.get(`${API}/shopping/grocery-budget-link`, () => HttpResponse.json({}, { status: 500 })));

    const { state } = await mountLink();

    expect(state.link.value).toBeNull();
  });

  it('offers only expense categories, since income cannot be a grocery ceiling', async () => {
    serveLink(link());
    serveCategories();
    const { state } = await mountLink();

    await state.loadCategories();

    expect(state.categories.value.map((c) => c.name)).toEqual(['Mercado', 'Transporte']);
    expect(state.categoriesError.value).toBeNull();
  });

  it('reports when the categories cannot be listed', async () => {
    serveLink(link());
    server.use(http.get(`${API}/all-categories`, () => HttpResponse.json({}, { status: 500 })));
    const { state } = await mountLink();

    await state.loadCategories();

    expect(state.categories.value).toEqual([]);
    expect(state.categoriesError.value).toBe('No pudimos cargar tus categorías.');
  });

  it('pins the chosen category, tells the owner and asks for the plan to be refetched', async () => {
    serveLink(link());
    const { state, onSaved } = await mountLink();
    let sent: unknown;
    server.use(
      http.put(`${API}/shopping/grocery-budget-link`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ data: link({ category_id: 7, category_name: 'Transporte', ceiling_state: 'set' }) });
      })
    );

    const saved = await state.save(7);

    expect(saved).toBe(true);
    expect(sent).toEqual({ category_id: 7 });
    expect(state.link.value?.category_name).toBe('Transporte');
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('Categoría elegida');
  });

  it('keeps everything as it was when the PUT fails, and says so', async () => {
    serveLink(link());
    const { state, onSaved } = await mountLink();
    server.use(http.put(`${API}/shopping/grocery-budget-link`, () => HttpResponse.json({}, { status: 500 })));

    const saved = await state.save(7);

    expect(saved).toBe(false);
    expect(state.link.value?.category_name).toBe('Mercado');
    expect(onSaved).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('No pudimos guardar la categoría. Intenta de nuevo.');
    expect(state.saving.value).toBe(false);
  });
});
