import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import { flushPromises } from '@vue/test-utils';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryHistory, createRouter } from 'vue-router';
import { server, API } from '../../msw/server';
import PantryView from '@/views/shopping/PantryView.vue';
import type { IPantryItem, IProduct } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

// "Today" for the view is read from the real clock; the fixtures are placed far
// from it on both sides so the suite does not depend on the day it runs.
const PAST = '2020-01-01T00:00:00.000000Z';
const FUTURE = '2099-01-01T00:00:00.000000Z';

const ARROZ: IProduct = { id: 3, user_id: null, slug: 'arroz', name: 'Arroz', unit: 'kg', is_active: true };
const ACEITE: IProduct = { id: 4, user_id: null, slug: 'aceite', name: 'Aceite', unit: 'l', is_active: true };

const stored = (over: Partial<IPantryItem> = {}): IPantryItem => ({
  id: 1,
  user_id: 4,
  product_id: 3,
  quantity: '2.500',
  unit: 'kg',
  acquisition_source: 'purchased',
  acquired_on: '2026-10-05T00:00:00.000000Z',
  expires_on: null,
  note: null,
  product: ARROZ,
  ...over
});

let listed: IPantryItem[];

const serve = (rows: IPantryItem[]) => {
  listed = rows;
  server.use(
    http.get(`${API}/shopping/pantry-items`, () => HttpResponse.json({ data: listed })),
    http.get(`${API}/shopping/products`, () => HttpResponse.json({ data: [ARROZ, ACEITE] }))
  );
};

const mountView = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/shopping/despensa', name: 'shopping-pantry', component: { template: '<div />' } },
      { path: '/shopping/recetario', name: 'shopping-recipes', component: { template: '<div />' } },
      { path: '/shopping/habitos', name: 'shopping-habits', component: { template: '<div />' } }
    ]
  });
  await router.push('/shopping/despensa');
  render(PantryView, { global: { plugins: [router], stubs: { 'v-icon': true } } });
  await flushPromises();
};

const pickInForm = async (name: string) => {
  await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
  await flushPromises();
  await userEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
};

beforeEach(() => vi.clearAllMocks());

describe('PantryView', () => {
  it('shows a skeleton while the pantry loads', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get(`${API}/shopping/pantry-items`, async () => {
        await gate;
        return HttpResponse.json({ data: [stored()] });
      }),
      http.get(`${API}/shopping/products`, () => HttpResponse.json({ data: [] }))
    );

    await mountView();
    expect(screen.getByRole('status', { name: 'Cargando la despensa' })).toBeInTheDocument();

    release();
    await flushPromises();

    expect(screen.queryByRole('status', { name: 'Cargando la despensa' })).toBeNull();
    expect(screen.getByText('Arroz')).toBeInTheDocument();
  });

  it('lists the items as rows', async () => {
    serve([stored(), stored({ id: 2, product_id: 4, product: ACEITE, quantity: '1.000', unit: 'l' })]);

    await mountView();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('2.5 kg · Comprado')).toBeInTheDocument();
    expect(screen.getByText('1 l · Comprado')).toBeInTheDocument();
  });

  it('keeps an expired item listed and marked "vencido"', async () => {
    serve([stored({ expires_on: PAST }), stored({ id: 2, product: ACEITE, product_id: 4, unit: 'l', expires_on: FUTURE })]);

    await mountView();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByText('vencido')).toHaveLength(1);
  });

  it('shows an empty state with a call to add the first item', async () => {
    serve([]);
    await mountView();

    expect(screen.getByText('Tu despensa está vacía')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Agregar mi primer producto' }));
    await flushPromises();

    expect(screen.getByRole('dialog', { name: 'Agregar a la despensa' })).toBeInTheDocument();
  });

  it('shows an error with a retry that loads again', async () => {
    server.use(
      http.get(`${API}/shopping/pantry-items`, () => HttpResponse.json({}, { status: 500 })),
      http.get(`${API}/shopping/products`, () => HttpResponse.json({ data: [] }))
    );
    await mountView();

    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar tu despensa.');

    serve([stored()]);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await flushPromises();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Arroz')).toBeInTheDocument();
  });

  describe('adding', () => {
    it('posts the item, refreshes the list, closes the form and tells the user', async () => {
      serve([]);
      let sent: unknown;
      server.use(
        http.post(`${API}/shopping/pantry-items`, async ({ request }) => {
          sent = await request.json();
          listed = [stored()];
          return HttpResponse.json({ data: stored() }, { status: 201 });
        })
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
      await flushPromises();
      await pickInForm('Arroz');
      await userEvent.type(screen.getByLabelText('Cantidad (kg)'), '2.5');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
      await flushPromises();

      expect(sent).toEqual({ product_id: 3, quantity: 2.5, unit: 'kg', acquisition_source: 'purchased', expires_on: null });
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByText('2.5 kg · Comprado')).toBeInTheDocument();
      expect(toast.success).toHaveBeenCalledWith('Agregado a tu despensa');
    });

    it('sends nothing when the quantity is missing and says why', async () => {
      serve([]);
      const post = vi.fn();
      server.use(http.post(`${API}/shopping/pantry-items`, () => { post(); return HttpResponse.json({}, { status: 201 }); }));
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
      await flushPromises();
      await pickInForm('Arroz');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
      await flushPromises();

      expect(screen.getByText('Ingresa una cantidad mayor que 0.')).toBeInTheDocument();
      expect(post).not.toHaveBeenCalled();
    });

    it('keeps the form open and shows the API unit error under the field on a 422', async () => {
      serve([]);
      server.use(
        http.post(`${API}/shopping/pantry-items`, () =>
          HttpResponse.json(
            { message: 'x', errors: { unit: ['La unidad no coincide con la unidad canonica del producto.'] } },
            { status: 422 }
          )
        )
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
      await flushPromises();
      await pickInForm('Arroz');
      await userEvent.type(screen.getByLabelText('Cantidad (kg)'), '2');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
      await flushPromises();

      expect(screen.getByText('La unidad no coincide con la unidad canonica del producto.')).toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Agregar a la despensa' })).toBeInTheDocument();
    });

    it('can create a product of its own from the picker and use it', async () => {
      serve([]);
      const mine: IProduct = { id: 9, user_id: 4, slug: null, name: 'Quinua', unit: 'kg', is_active: true };
      let created: unknown;
      server.use(
        http.post(`${API}/shopping/products`, async ({ request }) => {
          created = await request.json();
          return HttpResponse.json({ data: mine }, { status: 201 });
        })
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
      await flushPromises();
      await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
      await flushPromises();
      await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), 'quinua');
      expect(screen.getByText('No encontramos «quinua» en el catálogo.')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Crear mío' }));
      await userEvent.click(screen.getByRole('button', { name: 'Crear' }));
      await flushPromises();

      expect(created).toEqual({ name: 'quinua', unit: 'kg' });
      expect(screen.getByRole('button', { name: 'Cambiar producto: Quinua' })).toBeInTheDocument();
    });
  });

  describe('editing', () => {
    it('opens with the stored values and puts the change', async () => {
      serve([stored({ acquisition_source: 'gift' })]);
      let url = '';
      let sent: unknown;
      server.use(
        http.put(`${API}/shopping/pantry-items/:id`, async ({ request }) => {
          url = new URL(request.url).pathname;
          sent = await request.json();
          return HttpResponse.json({ data: stored() });
        })
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Editar Arroz' }));
      await fireEvent.update(screen.getByLabelText('Cantidad (kg)'), '4');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
      await flushPromises();

      expect(url).toBe('/shopping/pantry-items/1');
      expect(sent).toEqual({ product_id: 3, quantity: 4, unit: 'kg', acquisition_source: 'gift', expires_on: null });
      expect(toast.success).toHaveBeenCalledWith('Despensa actualizada');
    });
  });

  describe('deleting', () => {
    it('deletes after the user confirms in the sheet, and the row goes away', async () => {
      serve([stored()]);
      const del = vi.fn();
      server.use(
        http.delete(`${API}/shopping/pantry-items/:id`, () => {
          del();
          listed = [];
          return HttpResponse.json({ status: 'deleted' });
        })
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Eliminar Arroz' }));
      expect(screen.getByRole('dialog', { name: '¿Eliminar Arroz de tu despensa?' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
      await flushPromises();

      expect(del).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.queryByText('Arroz')).toBeNull();
      expect(screen.getByText('Tu despensa está vacía')).toBeInTheDocument();
    });

    it('sends nothing when the user cancels', async () => {
      serve([stored()]);
      const del = vi.fn();
      server.use(http.delete(`${API}/shopping/pantry-items/:id`, () => { del(); return HttpResponse.json({}); }));
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Eliminar Arroz' }));
      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(del).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByText('Arroz')).toBeInTheDocument();
    });

    it('keeps the sheet open and the row when the delete fails', async () => {
      serve([stored()]);
      server.use(http.delete(`${API}/shopping/pantry-items/:id`, () => HttpResponse.json({}, { status: 500 })));
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Eliminar Arroz' }));
      await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
      await flushPromises();

      expect(screen.getByRole('dialog', { name: '¿Eliminar Arroz de tu despensa?' })).toBeInTheDocument();
      expect(toast.error).toHaveBeenCalledWith('No pudimos eliminar el item. Intenta de nuevo.');
    });
  });
});
