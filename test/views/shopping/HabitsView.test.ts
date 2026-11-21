import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import { flushPromises } from '@vue/test-utils';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryHistory, createRouter } from 'vue-router';
import { server, API } from '../../msw/server';
import HabitsView from '@/views/shopping/HabitsView.vue';
import type { IConsumptionHabit, IProduct } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const POLLO: IProduct = { id: 3, user_id: null, slug: 'pollo', name: 'Pollo', unit: 'kg', is_active: true };
const LECHE: IProduct = { id: 4, user_id: null, slug: 'leche', name: 'Leche', unit: 'l', is_active: true };

const stored = (over: Partial<IConsumptionHabit> = {}): IConsumptionHabit => ({
  id: 1,
  user_id: 4,
  product_id: 3,
  weekly_quantity: '1.500',
  unit: 'kg',
  is_active: true,
  product: POLLO,
  ...over
});

let listed: IConsumptionHabit[];

const serve = (rows: IConsumptionHabit[]) => {
  listed = rows;
  server.use(
    http.get(`${API}/shopping/consumption-habits`, () => HttpResponse.json({ data: listed })),
    http.get(`${API}/shopping/products`, () => HttpResponse.json({ data: [POLLO, LECHE] }))
  );
};

const mountView = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/shopping/habitos', name: 'shopping-habits', component: { template: '<div />' } },
      { path: '/shopping/recetario', name: 'shopping-recipes', component: { template: '<div />' } },
      { path: '/shopping/despensa', name: 'shopping-pantry', component: { template: '<div />' } },
      { path: '/shopping/compra', name: 'shopping-compra', component: { template: '<div />' } }
    ]
  });
  await router.push('/shopping/habitos');
  render(HabitsView, { global: { plugins: [router], stubs: { 'v-icon': true } } });
  await flushPromises();
};

const pickInForm = async (name: string) => {
  await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
  await flushPromises();
  await userEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
};

beforeEach(() => vi.clearAllMocks());

describe('HabitsView', () => {
  it('shows a skeleton while the habits load', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get(`${API}/shopping/consumption-habits`, async () => {
        await gate;
        return HttpResponse.json({ data: [stored()] });
      }),
      http.get(`${API}/shopping/products`, () => HttpResponse.json({ data: [] }))
    );

    await mountView();
    expect(screen.getByRole('status', { name: 'Cargando los hábitos' })).toBeInTheDocument();

    release();
    await flushPromises();

    expect(screen.queryByRole('status', { name: 'Cargando los hábitos' })).toBeNull();
    expect(screen.getByText('Pollo')).toBeInTheDocument();
  });

  it('lists the habits as rows with their weekly quantity', async () => {
    serve([stored(), stored({ id: 2, product_id: 4, product: LECHE, weekly_quantity: '2.000', unit: 'l' })]);

    await mountView();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('1.5 kg por semana')).toBeInTheDocument();
    expect(screen.getByText('2 l por semana')).toBeInTheDocument();
  });

  it('shows an empty state with a call to declare the first habit', async () => {
    serve([]);
    await mountView();

    expect(screen.getByText('Aún no declaraste hábitos')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Declarar mi primer hábito' }));
    await flushPromises();

    expect(screen.getByRole('dialog', { name: 'Declarar hábito' })).toBeInTheDocument();
  });

  it('shows an error with a retry that loads again', async () => {
    server.use(
      http.get(`${API}/shopping/consumption-habits`, () => HttpResponse.json({}, { status: 500 })),
      http.get(`${API}/shopping/products`, () => HttpResponse.json({ data: [] }))
    );
    await mountView();

    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar tus hábitos.');

    serve([stored()]);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await flushPromises();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Pollo')).toBeInTheDocument();
  });

  describe('adding', () => {
    it('posts the habit with the product unit, refreshes the list and closes the form', async () => {
      serve([]);
      let sent: unknown;
      server.use(
        http.post(`${API}/shopping/consumption-habits`, async ({ request }) => {
          sent = await request.json();
          listed = [stored()];
          return HttpResponse.json({ data: stored() }, { status: 201 });
        })
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Declarar' }));
      await flushPromises();
      await pickInForm('Pollo');
      expect(screen.getByLabelText('Unidad')).toHaveValue('kg');
      await userEvent.type(screen.getByLabelText('Cantidad por semana'), '1.5');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
      await flushPromises();

      expect(sent).toEqual({ product_id: 3, weekly_quantity: 1.5, unit: 'kg' });
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByText('1.5 kg por semana')).toBeInTheDocument();
      expect(toast.success).toHaveBeenCalledWith('Hábito guardado');
    });

    it('sends nothing when the quantity is not above zero and says why', async () => {
      serve([]);
      const post = vi.fn();
      server.use(http.post(`${API}/shopping/consumption-habits`, () => { post(); return HttpResponse.json({}, { status: 201 }); }));
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Declarar' }));
      await flushPromises();
      await pickInForm('Pollo');
      await fireEvent.update(screen.getByLabelText('Cantidad por semana'), '0');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
      await flushPromises();

      expect(screen.getByText('Ingresa una cantidad mayor que 0.')).toBeInTheDocument();
      expect(post).not.toHaveBeenCalled();
    });

    it('keeps the form open and shows the API error under the field on a 422', async () => {
      serve([]);
      server.use(
        http.post(`${API}/shopping/consumption-habits`, () =>
          HttpResponse.json({ errors: { weekly_quantity: ['El campo weekly quantity debe ser numérico.'] } }, { status: 422 })
        )
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Declarar' }));
      await flushPromises();
      await pickInForm('Pollo');
      await userEvent.type(screen.getByLabelText('Cantidad por semana'), '2');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
      await flushPromises();

      expect(screen.getByText('El campo weekly quantity debe ser numérico.')).toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Declarar hábito' })).toBeInTheDocument();
    });
  });

  describe('editing', () => {
    it('opens with the stored values and puts the change', async () => {
      serve([stored()]);
      let url = '';
      let sent: unknown;
      server.use(
        http.put(`${API}/shopping/consumption-habits/:id`, async ({ request }) => {
          url = new URL(request.url).pathname;
          sent = await request.json();
          return HttpResponse.json({ data: stored() });
        })
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Editar Pollo' }));
      await fireEvent.update(screen.getByLabelText('Cantidad por semana'), '4');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
      await flushPromises();

      expect(url).toBe('/shopping/consumption-habits/1');
      expect(sent).toEqual({ product_id: 3, weekly_quantity: 4, unit: 'kg' });
      expect(toast.success).toHaveBeenCalledWith('Hábito actualizado');
    });
  });

  describe('deleting', () => {
    it('deletes after the user confirms in the sheet', async () => {
      serve([stored()]);
      const del = vi.fn();
      server.use(
        http.delete(`${API}/shopping/consumption-habits/:id`, () => {
          del();
          listed = [];
          return HttpResponse.json({ status: 'deleted' });
        })
      );
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Eliminar Pollo' }));
      expect(screen.getByRole('dialog', { name: '¿Eliminar el hábito de Pollo?' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
      await flushPromises();

      expect(del).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByText('Aún no declaraste hábitos')).toBeInTheDocument();
    });

    it('sends nothing when the user cancels', async () => {
      serve([stored()]);
      const del = vi.fn();
      server.use(http.delete(`${API}/shopping/consumption-habits/:id`, () => { del(); return HttpResponse.json({}); }));
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Eliminar Pollo' }));
      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(del).not.toHaveBeenCalled();
      expect(screen.getByText('Pollo')).toBeInTheDocument();
    });

    it('keeps the sheet open and the row when the delete fails', async () => {
      serve([stored()]);
      server.use(http.delete(`${API}/shopping/consumption-habits/:id`, () => HttpResponse.json({}, { status: 500 })));
      await mountView();

      await userEvent.click(screen.getByRole('button', { name: 'Eliminar Pollo' }));
      await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
      await flushPromises();

      expect(screen.getByRole('dialog', { name: '¿Eliminar el hábito de Pollo?' })).toBeInTheDocument();
      expect(toast.error).toHaveBeenCalledWith('No pudimos eliminar el hábito. Intenta de nuevo.');
    });
  });
});
