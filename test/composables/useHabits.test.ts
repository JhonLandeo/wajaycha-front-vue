import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { withSetup } from '../helpers/withSetup';
import { useHabits } from '@/composables/useHabits';
import type { IConsumptionHabit, IConsumptionHabitPayload } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const habit = (over: Partial<IConsumptionHabit> = {}): IConsumptionHabit => ({
  id: 1,
  user_id: 4,
  product_id: 3,
  weekly_quantity: '1.500',
  unit: 'kg',
  is_active: true,
  product: { id: 3, user_id: null, slug: 'pollo', name: 'Pollo', unit: 'kg', is_active: true },
  ...over
});

const payload: IConsumptionHabitPayload = { product_id: 3, weekly_quantity: 1.5, unit: 'kg' };

let listed: IConsumptionHabit[];

const serveList = (rows: IConsumptionHabit[]) => {
  listed = rows;
  server.use(http.get(`${API}/shopping/consumption-habits`, () => HttpResponse.json({ data: listed })));
};

const mountHabits = async () => {
  const [state] = withSetup(() => useHabits());
  await flushPromises();
  return state;
};

beforeEach(() => vi.clearAllMocks());

describe('useHabits', () => {
  it('starts loading and holds the habits once the API answers', async () => {
    serveList([habit(), habit({ id: 2 })]);

    const [state] = withSetup(() => useHabits());
    expect(state.loading.value).toBe(true);
    await flushPromises();

    expect(state.loading.value).toBe(false);
    expect(state.habits.value.map((h) => h.id)).toEqual([1, 2]);
  });

  it('reports a failed load and retries', async () => {
    server.use(http.get(`${API}/shopping/consumption-habits`, () => HttpResponse.json({}, { status: 500 })));
    const state = await mountHabits();

    expect(state.error.value).toBe('No pudimos cargar tus hábitos.');
    expect(state.habits.value).toEqual([]);

    serveList([habit()]);
    await state.load();

    expect(state.error.value).toBeNull();
    expect(state.habits.value).toHaveLength(1);
  });

  describe('save', () => {
    it('creates the habit, refreshes the list and tells the user', async () => {
      serveList([]);
      const state = await mountHabits();
      let sent: unknown;
      server.use(
        http.post(`${API}/shopping/consumption-habits`, async ({ request }) => {
          sent = await request.json();
          listed = [habit()];
          return HttpResponse.json({ data: habit() }, { status: 201 });
        })
      );

      const ok = await state.save(payload);

      expect(ok).toBe(true);
      expect(sent).toEqual(payload);
      expect(state.habits.value).toHaveLength(1);
      expect(toast.success).toHaveBeenCalledWith('Hábito guardado');
    });

    it('updates an existing habit by id', async () => {
      serveList([habit()]);
      const state = await mountHabits();
      let url = '';
      server.use(
        http.put(`${API}/shopping/consumption-habits/:id`, ({ request }) => {
          url = new URL(request.url).pathname;
          return HttpResponse.json({ data: habit({ weekly_quantity: '3.000' }) });
        })
      );

      const ok = await state.save({ ...payload, weekly_quantity: 3 }, 1);

      expect(ok).toBe(true);
      expect(url).toBe('/shopping/consumption-habits/1');
      expect(toast.success).toHaveBeenCalledWith('Hábito actualizado');
    });

    it('keeps the field errors of a 422 and does not refresh', async () => {
      serveList([habit()]);
      const state = await mountHabits();
      server.use(
        http.post(`${API}/shopping/consumption-habits`, () =>
          HttpResponse.json({ errors: { unit: ['La unidad no coincide con la unidad canonica del producto.'] } }, { status: 422 })
        )
      );

      const ok = await state.save({ ...payload, unit: 'l' });

      expect(ok).toBe(false);
      expect(state.formErrors.value).toEqual({ unit: 'La unidad no coincide con la unidad canonica del producto.' });
      expect(toast.success).not.toHaveBeenCalled();
    });

    it('toasts a failure that is not validation, then clears errors on demand', async () => {
      serveList([]);
      const state = await mountHabits();
      server.use(http.post(`${API}/shopping/consumption-habits`, () => HttpResponse.json({}, { status: 500 })));

      const ok = await state.save(payload);

      expect(ok).toBe(false);
      expect(toast.error).toHaveBeenCalledWith('No pudimos guardar el hábito. Intenta de nuevo.');

      state.formErrors.value = { quantity: 'x' };
      state.clearFormErrors();
      expect(state.formErrors.value).toEqual({});
    });
  });

  describe('remove', () => {
    it('deletes the habit and drops its row', async () => {
      serveList([habit(), habit({ id: 2 })]);
      const state = await mountHabits();
      server.use(
        http.delete(`${API}/shopping/consumption-habits/:id`, () => {
          listed = listed.filter((h) => h.id !== 1);
          return HttpResponse.json({ status: 'deleted' });
        })
      );

      const ok = await state.remove(1);

      expect(ok).toBe(true);
      expect(state.habits.value.map((h) => h.id)).toEqual([2]);
      expect(toast.success).toHaveBeenCalledWith('Hábito eliminado');
    });

    it('keeps the row and says so when the delete fails', async () => {
      serveList([habit()]);
      const state = await mountHabits();
      server.use(http.delete(`${API}/shopping/consumption-habits/:id`, () => HttpResponse.json({}, { status: 500 })));

      const ok = await state.remove(1);

      expect(ok).toBe(false);
      expect(state.habits.value).toHaveLength(1);
      expect(toast.error).toHaveBeenCalledWith('No pudimos eliminar el hábito. Intenta de nuevo.');
    });
  });
});
