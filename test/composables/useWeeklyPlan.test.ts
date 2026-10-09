import { describe, it, expect, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { withSetup } from '../helpers/withSetup';
import { useWeeklyPlan } from '@/composables/useWeeklyPlan';
import type { IWeeklyPlan } from '@/interfaces/IShopping';

vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() })
}));

const plan = (over: Partial<IWeeklyPlan> = {}): IWeeklyPlan => ({
  week: { starts_on: '2026-10-05', ends_on: '2026-10-11' },
  lines: [],
  covered: [],
  ceiling_state: 'unlinked',
  ceiling_resolution: 'name_not_found',
  ceiling: null,
  estimate: null,
  ...over
});

const line = {
  product_id: 1,
  product_name: 'Pollo',
  unit: 'kg' as const,
  needed_quantity: 1.5,
  available_quantity: 0,
  expired_quantity: 0,
  unmatched_unit_quantity: 0,
  to_buy_quantity: 1.5,
  has_unit_mismatch: false,
  soonest_expiry_on: null
};

const servePlan = (body: IWeeklyPlan) =>
  server.use(http.get(`${API}/shopping/weekly-plan`, () => HttpResponse.json({ data: body })));

describe('useWeeklyPlan', () => {
  it('starts loading and holds the plan once the API answers', async () => {
    servePlan(plan({ lines: [line] }));

    const [state] = withSetup(() => useWeeklyPlan());

    expect(state.loading.value).toBe(true);
    expect(state.plan.value).toBeNull();

    await flushPromises();

    expect(state.loading.value).toBe(false);
    expect(state.error.value).toBeNull();
    expect(state.plan.value?.lines.map((l) => l.product_name)).toEqual(['Pollo']);
  });

  it('reads a plan that lacks every price key exactly like phase 1', async () => {
    // A backend that deployed before prices: no `price`, no `wholesale_trend`, no `estimate`.
    servePlan(plan({ lines: [line], estimate: undefined }));

    const [state] = withSetup(() => useWeeklyPlan());
    await flushPromises();

    expect(state.plan.value?.lines[0].price).toBeUndefined();
    expect(state.plan.value?.estimate).toBeUndefined();
    expect(state.isEmpty.value).toBe(false);
  });

  it.each([
    ['no habit at all', plan(), true],
    ['habits fully covered by the pantry', plan({ covered: [{ product_id: 1, product_name: 'Arroz', unit: 'kg', needed_quantity: 1, available_quantity: 2 }] }), false],
    ['something left to buy', plan({ lines: [line] }), false]
  ])('says whether the plan is empty: %s', async (_label, body, empty) => {
    servePlan(body);

    const [state] = withSetup(() => useWeeklyPlan());
    await flushPromises();

    expect(state.isEmpty.value).toBe(empty);
  });

  it('reports a failure and drops any previous plan instead of keeping a stale one', async () => {
    servePlan(plan({ lines: [line] }));
    const [state] = withSetup(() => useWeeklyPlan());
    await flushPromises();
    expect(state.plan.value).not.toBeNull();

    server.use(http.get(`${API}/shopping/weekly-plan`, () => HttpResponse.json({ message: 'x' }, { status: 500 })));
    await state.load();

    expect(state.error.value).toBe('No pudimos cargar tu plan de compras.');
    expect(state.plan.value).toBeNull();
    expect(state.loading.value).toBe(false);
  });

  it('retries after a failure and clears the error', async () => {
    server.use(http.get(`${API}/shopping/weekly-plan`, () => HttpResponse.json({}, { status: 500 })));
    const [state] = withSetup(() => useWeeklyPlan());
    await flushPromises();
    expect(state.error.value).not.toBeNull();

    servePlan(plan({ lines: [line] }));
    await state.load();

    expect(state.error.value).toBeNull();
    expect(state.plan.value?.lines).toHaveLength(1);
  });

  it('keeps the plan on screen while it refreshes in place', async () => {
    servePlan(plan({ lines: [line] }));
    const [state] = withSetup(() => useWeeklyPlan());
    await flushPromises();

    servePlan(plan({ lines: [{ ...line, product_name: 'Pavo' }] }));
    const refreshing = state.load();

    expect(state.plan.value?.lines[0].product_name).toBe('Pollo');
    await refreshing;
    expect(state.plan.value?.lines[0].product_name).toBe('Pavo');
  });

  it('ignores an answer that arrives after a newer request already landed', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let calls = 0;
    server.use(
      http.get(`${API}/shopping/weekly-plan`, async () => {
        calls += 1;
        if (calls === 1) {
          await gate;
          return HttpResponse.json({ data: plan({ lines: [{ ...line, product_name: 'Viejo' }] }) });
        }
        return HttpResponse.json({ data: plan({ lines: [{ ...line, product_name: 'Nuevo' }] }) });
      })
    );

    const [state] = withSetup(() => useWeeklyPlan());
    await state.load();
    release();
    await flushPromises();

    expect(state.plan.value?.lines[0].product_name).toBe('Nuevo');
  });
});
