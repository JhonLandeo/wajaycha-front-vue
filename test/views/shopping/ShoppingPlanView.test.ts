import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/vue';
import { flushPromises } from '@vue/test-utils';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createRouter, createMemoryHistory } from 'vue-router';
import { server, API } from '../../msw/server';
import ShoppingPlanView from '@/views/shopping/ShoppingPlanView.vue';
import { coveredLine, estimate, planLine, unknownPrice, weeklyPlan } from './fixtures';
import type { IGroceryBudgetLink, IWeeklyPlan } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const CATEGORIES = [
  { id: 5, name: 'Mercado', type: 'expense', monthly_budget: 500 },
  { id: 7, name: 'Transporte', type: 'expense', monthly_budget: 300 }
];

const link = (over: Partial<IGroceryBudgetLink> = {}): IGroceryBudgetLink => ({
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

let planCalls: number;

const serve = (plan: IWeeklyPlan, linkBody = link()) => {
  planCalls = 0;
  server.use(
    http.get(`${API}/shopping/weekly-plan`, () => {
      planCalls += 1;
      return HttpResponse.json({ data: plan });
    }),
    http.get(`${API}/shopping/grocery-budget-link`, () => HttpResponse.json({ data: linkBody })),
    http.get(`${API}/all-categories`, () => HttpResponse.json(CATEGORIES))
  );
};

const mountView = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/shopping', name: 'shopping', component: { template: '<div />' } },
      { path: '/shopping/habits', name: 'shopping-habits', component: { template: '<div />' } }
    ]
  });
  await router.push('/shopping');
  render(ShoppingPlanView, { global: { plugins: [router], stubs: { 'v-icon': true } } });
  await flushPromises();
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ShoppingPlanView', () => {
  it('shows a skeleton while the plan loads', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get(`${API}/shopping/weekly-plan`, async () => {
        await gate;
        return HttpResponse.json({ data: weeklyPlan() });
      }),
      http.get(`${API}/shopping/grocery-budget-link`, () => HttpResponse.json({ data: link() }))
    );

    await mountView();

    expect(screen.getByRole('status', { name: 'Cargando el plan de compras' })).toBeInTheDocument();
    expect(screen.queryByText('Pollo')).toBeNull();

    release();
    await flushPromises();

    expect(screen.queryByRole('status', { name: 'Cargando el plan de compras' })).toBeNull();
    expect(screen.getByText('Pollo')).toBeInTheDocument();
  });

  it('lists the lines as rows with quantity and price, under the week they belong to', async () => {
    serve(
      weeklyPlan({
        lines: [planLine(), planLine({ product_id: 2, product_name: 'Papa', to_buy_quantity: 2, price: unknownPrice() })],
        estimate: estimate({ total: 13.35, priced_lines: 1, unpriced_lines: 1, is_partial: true })
      })
    );

    await mountView();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Comprar 1.5 kg')).toBeInTheDocument();
    expect(screen.getByText('Comprar 2 kg')).toBeInTheDocument();
    expect(screen.getByText('sin precio')).toBeInTheDocument();
    expect(screen.getByText('Semana del 05/10 al 11/10')).toBeInTheDocument();
    expect(screen.getByText('parcial: faltan 1 sin precio')).toBeInTheDocument();
  });

  it('keeps the covered products collapsed behind a count', async () => {
    serve(weeklyPlan({ covered: [coveredLine(), coveredLine({ product_id: 10, product_name: 'Lentejas' })] }));

    await mountView();

    expect(screen.getByRole('button', { name: /Cubierto \(2\)/ })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Lentejas')).toBeNull();
  });

  it('says the pantry covers everything when nothing is left to buy', async () => {
    serve(weeklyPlan({ lines: [], covered: [coveredLine()], estimate: estimate({ total: 0, priced_lines: 0 }) }));

    await mountView();

    expect(screen.getByText('Tu despensa cubre todo lo de esta semana')).toBeInTheDocument();
    expect(screen.queryByText('Declarar hábitos')).toBeNull();
  });

  it('renders exactly like phase 1 when the backend predates prices', async () => {
    const old = weeklyPlan();
    delete old.estimate;
    old.lines = [{ ...planLine(), price: undefined, wholesale_trend: undefined }];
    serve(old);

    await mountView();

    expect(screen.getByText('Pollo')).toBeInTheDocument();
    expect(screen.getByText('Comprar 1.5 kg')).toBeInTheDocument();
    expect(screen.queryByText('sin precio')).toBeNull();
    expect(screen.queryByText('Total estimado')).toBeNull();
  });

  it('shows an error with a retry that fetches the plan again', async () => {
    server.use(
      http.get(`${API}/shopping/weekly-plan`, () => HttpResponse.json({}, { status: 500 })),
      http.get(`${API}/shopping/grocery-budget-link`, () => HttpResponse.json({ data: link() }))
    );
    await mountView();

    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar tu plan de compras.');

    serve(weeklyPlan());
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await flushPromises();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Pollo')).toBeInTheDocument();
  });

  it('invites the user to declare habits when there are none', async () => {
    serve(weeklyPlan({ lines: [], covered: [], estimate: estimate({ total: 0, priced_lines: 0 }) }));

    await mountView();

    expect(screen.getByRole('link', { name: 'Declarar hábitos' })).toHaveAttribute('href', '/shopping/habits');
    expect(screen.queryByText('Total estimado')).toBeNull();
  });

  describe('ceiling', () => {
    it('invites to pick a category when unlinked, then saves the choice and refetches the plan', async () => {
      serve(weeklyPlan({ ceiling_state: 'unlinked' }));
      let sent: unknown;
      server.use(
        http.put(`${API}/shopping/grocery-budget-link`, async ({ request }) => {
          sent = await request.json();
          return HttpResponse.json({ data: link({ ceiling_state: 'set', category_id: 7, category_name: 'Transporte' }) });
        })
      );
      await mountView();
      expect(planCalls).toBe(1);

      await userEvent.click(screen.getByRole('button', { name: 'Elegir categoría' }));
      await flushPromises();
      await userEvent.click(screen.getByRole('radio', { name: 'Transporte' }));
      await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
      await flushPromises();

      expect(sent).toEqual({ category_id: 7 });
      expect(planCalls).toBe(2);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(toast.success).toHaveBeenCalledWith('Categoría elegida');
    });

    it('keeps the sheet open and tells the user when the save fails', async () => {
      serve(weeklyPlan({ ceiling_state: 'unlinked' }));
      server.use(http.put(`${API}/shopping/grocery-budget-link`, () => HttpResponse.json({}, { status: 500 })));
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Elegir categoría' }));
      await flushPromises();
      await userEvent.click(screen.getByRole('radio', { name: 'Mercado' }));
      await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
      await flushPromises();

      expect(screen.getByRole('dialog', { name: 'Elegir categoría' })).toBeInTheDocument();
      expect(toast.error).toHaveBeenCalledWith('No pudimos guardar la categoría. Intenta de nuevo.');
      expect(planCalls).toBe(1);
    });

    it('closes the sheet without saving when the user dismisses it', async () => {
      serve(weeklyPlan({ ceiling_state: 'unlinked' }));
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Elegir categoría' }));
      await flushPromises();
      await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('names the unbudgeted category from the link, since the plan carries no reading for it', async () => {
      serve(
        weeklyPlan({ ceiling_state: 'unbudgeted', ceiling_resolution: null }),
        link({ ceiling_state: 'unbudgeted', category_id: 5, category_name: 'Mercado' })
      );

      await mountView();

      expect(screen.getByText('Mercado no tiene un presupuesto')).toBeInTheDocument();
    });

    it('shows the bar and the comparison once the ceiling is set', async () => {
      serve(
        weeklyPlan({
          ceiling_state: 'set',
          ceiling_resolution: null,
          ceiling: {
            category_id: 5,
            category_name: 'Mercado',
            amount: 500,
            spent: 120,
            remaining: 380,
            is_exceeded: false,
            overspend: 0,
            budget_period: 'monthly',
            window_starts_at: '2026-10-01',
            window_ends_at: '2026-10-31'
          },
          estimate: estimate({
            total: 13.35,
            priced_lines: 1,
            ceiling_comparison: { remaining: 380, remaining_after_estimate: 366.65, would_exceed: false }
          })
        })
      );

      await mountView();

      expect(screen.getByText('Te quedan S/ 380.00')).toBeInTheDocument();
      expect(screen.getByText('queda S/ 366.65 después de la compra')).toBeInTheDocument();
    });
  });
});
