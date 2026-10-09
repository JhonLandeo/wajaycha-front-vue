import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { withSetup } from '../helpers/withSetup';
import { usePantry } from '@/composables/usePantry';
import type { IPantryItem, IPantryItemPayload } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const item = (over: Partial<IPantryItem> = {}): IPantryItem => ({
  id: 1,
  user_id: 4,
  product_id: 3,
  quantity: '2.500',
  unit: 'kg',
  acquisition_source: 'purchased',
  acquired_on: '2026-10-05T00:00:00.000000Z',
  expires_on: null,
  note: null,
  product: { id: 3, user_id: null, slug: 'arroz', name: 'Arroz', unit: 'kg', is_active: true },
  ...over
});

const payload: IPantryItemPayload = {
  product_id: 3,
  quantity: 2.5,
  unit: 'kg',
  acquisition_source: 'purchased'
};

let listed: IPantryItem[];

const serveList = (rows: IPantryItem[]) => {
  listed = rows;
  server.use(http.get(`${API}/shopping/pantry-items`, () => HttpResponse.json({ data: listed })));
};

const mountPantry = async () => {
  const [state] = withSetup(() => usePantry());
  await flushPromises();
  return state;
};

beforeEach(() => vi.clearAllMocks());

describe('usePantry', () => {
  it('starts loading and holds the items once the API answers', async () => {
    serveList([item(), item({ id: 2 })]);

    const [state] = withSetup(() => usePantry());
    expect(state.loading.value).toBe(true);
    await flushPromises();

    expect(state.loading.value).toBe(false);
    expect(state.items.value.map((i) => i.id)).toEqual([1, 2]);
  });

  it('reports a failed load and retries', async () => {
    server.use(http.get(`${API}/shopping/pantry-items`, () => HttpResponse.json({}, { status: 500 })));
    const state = await mountPantry();

    expect(state.error.value).toBe('No pudimos cargar tu despensa.');
    expect(state.items.value).toEqual([]);

    serveList([item()]);
    await state.load();

    expect(state.error.value).toBeNull();
    expect(state.items.value).toHaveLength(1);
  });

  describe('save', () => {
    it('creates the item, refreshes the list and tells the user', async () => {
      serveList([]);
      const state = await mountPantry();
      let sent: unknown;
      server.use(
        http.post(`${API}/shopping/pantry-items`, async ({ request }) => {
          sent = await request.json();
          listed = [item()];
          return HttpResponse.json({ data: item() }, { status: 201 });
        })
      );

      const ok = await state.save(payload);

      expect(ok).toBe(true);
      expect(sent).toEqual(payload);
      expect(state.items.value).toHaveLength(1);
      expect(toast.success).toHaveBeenCalledWith('Agregado a tu despensa');
      expect(state.formErrors.value).toEqual({});
    });

    it('updates an existing item by id', async () => {
      serveList([item()]);
      const state = await mountPantry();
      let url = '';
      server.use(
        http.put(`${API}/shopping/pantry-items/:id`, ({ request }) => {
          url = new URL(request.url).pathname;
          return HttpResponse.json({ data: item({ quantity: '4.000' }) });
        })
      );

      const ok = await state.save({ ...payload, quantity: 4 }, 1);

      expect(ok).toBe(true);
      expect(url).toBe('/shopping/pantry-items/1');
      expect(toast.success).toHaveBeenCalledWith('Despensa actualizada');
    });

    it('keeps the field errors of a 422 so the form can paint them, and refreshes nothing', async () => {
      serveList([item()]);
      const state = await mountPantry();
      let gets = 0;
      server.use(
        http.get(`${API}/shopping/pantry-items`, () => { gets += 1; return HttpResponse.json({ data: listed }); }),
        http.post(`${API}/shopping/pantry-items`, () =>
          HttpResponse.json(
            { message: 'x', errors: { unit: ['La unidad no coincide con la unidad canonica del producto.'] } },
            { status: 422 }
          )
        )
      );

      const ok = await state.save({ ...payload, unit: 'l' });

      expect(ok).toBe(false);
      expect(state.formErrors.value).toEqual({ unit: 'La unidad no coincide con la unidad canonica del producto.' });
      expect(gets).toBe(0);
      expect(toast.success).not.toHaveBeenCalled();
    });

    it('toasts a failure that is not validation', async () => {
      serveList([]);
      const state = await mountPantry();
      server.use(http.post(`${API}/shopping/pantry-items`, () => HttpResponse.json({}, { status: 500 })));

      const ok = await state.save(payload);

      expect(ok).toBe(false);
      expect(toast.error).toHaveBeenCalledWith('No pudimos guardar el item. Intenta de nuevo.');
      expect(state.formErrors.value).toEqual({});
    });

    it('forgets the previous errors on the next attempt', async () => {
      serveList([]);
      const state = await mountPantry();
      server.use(
        http.post(`${API}/shopping/pantry-items`, () =>
          HttpResponse.json({ errors: { quantity: ['mal'] } }, { status: 422 })
        )
      );
      await state.save(payload);
      expect(state.formErrors.value).toEqual({ quantity: 'mal' });

      state.clearFormErrors();

      expect(state.formErrors.value).toEqual({});
    });
  });

  describe('remove', () => {
    it('deletes the item and drops its row', async () => {
      serveList([item(), item({ id: 2 })]);
      const state = await mountPantry();
      server.use(
        http.delete(`${API}/shopping/pantry-items/:id`, () => {
          listed = listed.filter((i) => i.id !== 1);
          return HttpResponse.json({ status: 'deleted' });
        })
      );

      const ok = await state.remove(1);

      expect(ok).toBe(true);
      expect(state.items.value.map((i) => i.id)).toEqual([2]);
      expect(toast.success).toHaveBeenCalledWith('Eliminado de tu despensa');
    });

    it('keeps the row and says so when the delete fails', async () => {
      serveList([item()]);
      const state = await mountPantry();
      server.use(http.delete(`${API}/shopping/pantry-items/:id`, () => HttpResponse.json({}, { status: 500 })));

      const ok = await state.remove(1);

      expect(ok).toBe(false);
      expect(state.items.value).toHaveLength(1);
      expect(toast.error).toHaveBeenCalledWith('No pudimos eliminar el item. Intenta de nuevo.');
      expect(state.saving.value).toBe(false);
    });
  });
});
