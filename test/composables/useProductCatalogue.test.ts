import { describe, it, expect, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { withSetup } from '../helpers/withSetup';
import { useProductCatalogue } from '@/composables/useProductCatalogue';
import type { IProduct } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const product = (over: Partial<IProduct> & { id: number; name: string }): IProduct => ({
  user_id: null,
  slug: over.name.toLowerCase(),
  unit: 'kg',
  is_active: true,
  ...over
});

const CATALOGUE = [
  product({ id: 1, name: 'Arroz' }),
  product({ id: 2, name: 'Aceite', unit: 'l' }),
  product({ id: 3, name: 'Plátano', unit: 'unidad' })
];

const serveCatalogue = (rows = CATALOGUE) =>
  server.use(http.get(`${API}/shopping/products`, () => HttpResponse.json({ data: rows })));

const mountCatalogue = async () => {
  const [state] = withSetup(() => useProductCatalogue());
  await flushPromises();
  return state;
};

describe('useProductCatalogue', () => {
  it('loads the visible catalogue on mount', async () => {
    serveCatalogue();

    const state = await mountCatalogue();

    expect(state.loading.value).toBe(false);
    expect(state.products.value.map((p) => p.name)).toEqual(['Arroz', 'Aceite', 'Plátano']);
  });

  it('narrows the list as the user types, ignoring case and accents', async () => {
    serveCatalogue();
    const state = await mountCatalogue();

    state.query.value = 'a';
    expect(state.filtered.value.map((p) => p.name)).toEqual(['Arroz', 'Aceite', 'Plátano']);

    state.query.value = 'ARR';
    expect(state.filtered.value.map((p) => p.name)).toEqual(['Arroz']);

    state.query.value = 'platano';
    expect(state.filtered.value.map((p) => p.name)).toEqual(['Plátano']);
  });

  it('has no match for text that is not in the catalogue', async () => {
    serveCatalogue();
    const state = await mountCatalogue();

    state.query.value = 'quinua';

    expect(state.filtered.value).toEqual([]);
    expect(state.products.value).toHaveLength(3);
  });

  it('reports a failed load', async () => {
    server.use(http.get(`${API}/shopping/products`, () => HttpResponse.json({}, { status: 500 })));

    const state = await mountCatalogue();

    expect(state.error.value).toBe('No pudimos cargar los productos.');
    expect(state.products.value).toEqual([]);
  });

  it('reloads after a failure', async () => {
    server.use(http.get(`${API}/shopping/products`, () => HttpResponse.json({}, { status: 500 })));
    const state = await mountCatalogue();

    serveCatalogue();
    await state.load();

    expect(state.error.value).toBeNull();
    expect(state.products.value).toHaveLength(3);
  });

  describe('create', () => {
    it('posts the new product and returns it, kept in alphabetical order', async () => {
      serveCatalogue();
      const state = await mountCatalogue();
      let sent: unknown;
      server.use(
        http.post(`${API}/shopping/products`, async ({ request }) => {
          sent = await request.json();
          return HttpResponse.json(
            { data: product({ id: 9, name: 'Quinua', user_id: 4, slug: null }) },
            { status: 201 }
          );
        })
      );

      const created = await state.create({ name: ' Quinua ', unit: 'kg' });

      expect(sent).toEqual({ name: 'Quinua', unit: 'kg' });
      expect(created?.id).toBe(9);
      expect(state.products.value.map((p) => p.name)).toEqual(['Aceite', 'Arroz', 'Plátano', 'Quinua']);
      expect(toast.success).toHaveBeenCalledWith('Producto creado');
    });

    it('refuses an empty name without calling the API', async () => {
      serveCatalogue();
      const state = await mountCatalogue();
      const spy = vi.fn();
      server.use(http.post(`${API}/shopping/products`, () => { spy(); return HttpResponse.json({}); }));

      const created = await state.create({ name: '   ', unit: 'kg' });

      expect(created).toBeNull();
      expect(state.createErrors.value).toEqual({ name: 'Escribe un nombre.' });
      expect(spy).not.toHaveBeenCalled();
    });

    it('refuses a unit outside the enum without calling the API', async () => {
      serveCatalogue();
      const state = await mountCatalogue();
      const spy = vi.fn();
      server.use(http.post(`${API}/shopping/products`, () => { spy(); return HttpResponse.json({}); }));

      const created = await state.create({ name: 'Quinua', unit: 'docena' as never });

      expect(created).toBeNull();
      expect(state.createErrors.value).toEqual({ unit: 'Elige una unidad válida.' });
      expect(spy).not.toHaveBeenCalled();
    });

    it('shows the API duplicate error under the field and creates nothing', async () => {
      serveCatalogue();
      const state = await mountCatalogue();
      server.use(
        http.post(`${API}/shopping/products`, () =>
          HttpResponse.json(
            { message: 'x', errors: { name: ['Ya existe un producto con ese nombre en tu catálogo.'] } },
            { status: 422 }
          )
        )
      );

      const created = await state.create({ name: 'Arroz', unit: 'kg' });

      expect(created).toBeNull();
      expect(state.createErrors.value).toEqual({ name: 'Ya existe un producto con ese nombre en tu catálogo.' });
      expect(state.products.value).toHaveLength(3);
    });

    it('falls back to a general message on a failure that is not validation', async () => {
      serveCatalogue();
      const state = await mountCatalogue();
      server.use(http.post(`${API}/shopping/products`, () => HttpResponse.json({}, { status: 500 })));

      const created = await state.create({ name: 'Quinua', unit: 'kg' });

      expect(created).toBeNull();
      expect(state.createErrors.value).toEqual({ _: 'No pudimos crear el producto. Intenta de nuevo.' });
    });

    it('clears the previous errors on the next attempt', async () => {
      serveCatalogue();
      const state = await mountCatalogue();
      await state.create({ name: '', unit: 'kg' });
      expect(state.createErrors.value.name).toBeDefined();

      server.use(
        http.post(`${API}/shopping/products`, () =>
          HttpResponse.json({ data: product({ id: 9, name: 'Quinua' }) }, { status: 201 })
        )
      );
      await state.create({ name: 'Quinua', unit: 'kg' });

      expect(state.createErrors.value).toEqual({});
    });
  });
});
