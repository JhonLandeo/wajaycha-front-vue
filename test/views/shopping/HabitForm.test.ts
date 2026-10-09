import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import HabitForm from '@/views/shopping/components/HabitForm.vue';
import type { IConsumptionHabit, IProduct } from '@/interfaces/IShopping';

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

const mountForm = (over: Record<string, unknown> = {}) => {
  const createProduct = vi.fn();
  const result = render(HabitForm, {
    props: {
      habit: null,
      products: [POLLO, LECHE],
      query: '',
      catalogueLoading: false,
      catalogueError: null,
      creating: false,
      createErrors: {},
      createProduct,
      saving: false,
      serverErrors: {},
      ...over
    },
    global: { stubs: { 'v-icon': true } }
  });
  return { ...result, createProduct };
};

const pickProduct = async (name: string) => {
  await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
  await userEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
};

const save = () => userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

describe('HabitForm', () => {
  it('shows the canonical unit of the chosen product in a field the user cannot edit', async () => {
    mountForm();
    await pickProduct('Leche');

    const unit = screen.getByLabelText('Unidad');

    expect(unit).toHaveValue('l');
    expect(unit).toHaveAttribute('readonly');
  });

  it('follows the unit when the user picks another product', async () => {
    mountForm();
    await pickProduct('Pollo');
    expect(screen.getByLabelText('Unidad')).toHaveValue('kg');

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar producto: Pollo' }));
    await userEvent.click(screen.getByRole('button', { name: /Leche/ }));

    expect(screen.getByLabelText('Unidad')).toHaveValue('l');
  });

  it('refuses to save without a product and sends nothing', async () => {
    const { emitted } = mountForm();

    await save();

    expect(screen.getByText('Elige un producto.')).toBeInTheDocument();
    expect(emitted().save).toBeUndefined();
  });

  it.each([
    ['empty', ''],
    ['zero', '0'],
    ['negative', '-1']
  ])('shows an inline error and sends nothing when the weekly quantity is %s', async (_label, value) => {
    const { emitted } = mountForm();
    await pickProduct('Pollo');
    if (value !== '') {
      await fireEvent.update(screen.getByLabelText('Cantidad por semana'), value);
    }

    await save();

    expect(screen.getByText('Ingresa una cantidad mayor que 0.')).toBeInTheDocument();
    expect(emitted().save).toBeUndefined();
  });

  it('emits the payload with the product unit', async () => {
    const { emitted } = mountForm();
    await pickProduct('Pollo');
    await userEvent.type(screen.getByLabelText('Cantidad por semana'), '1.5');

    await save();

    expect(emitted().save).toEqual([[{ product_id: 3, weekly_quantity: 1.5, unit: 'kg' }]]);
  });

  it('paints the API errors under their fields', () => {
    mountForm({
      serverErrors: {
        unit: 'La unidad no coincide con la unidad canonica del producto.',
        weekly_quantity: 'El campo weekly quantity debe ser numérico.'
      }
    });

    expect(screen.getByText('La unidad no coincide con la unidad canonica del producto.')).toBeInTheDocument();
    expect(screen.getByText('El campo weekly quantity debe ser numérico.')).toBeInTheDocument();
  });

  it('creates a product of its own from the picker and selects it', async () => {
    const mine: IProduct = { id: 9, user_id: 4, slug: null, name: 'Quinua', unit: 'kg', is_active: true };
    const { createProduct } = mountForm();
    createProduct.mockResolvedValue(mine);

    await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
    await userEvent.click(screen.getByRole('button', { name: 'Crear mío' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Quinua');
    await userEvent.click(screen.getByRole('button', { name: 'Crear' }));

    expect(screen.getByRole('button', { name: 'Cambiar producto: Quinua' })).toBeInTheDocument();
  });

  it('relays the search and the retry of the picker to the owner', async () => {
    const { emitted } = mountForm({ catalogueError: 'No pudimos cargar los productos.', products: [] });

    await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), 'p');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(emitted()['update:query']).toEqual([['p']]);
    expect(emitted().retry).toHaveLength(1);
  });

  it('does not submit while the picker is open', async () => {
    const { emitted } = mountForm();

    await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), '{Enter}');

    expect(emitted().save).toBeUndefined();
  });

  describe('editing', () => {
    it('starts from the stored values and locks the product', () => {
      mountForm({ habit: stored() });

      expect(screen.getByRole('dialog', { name: 'Editar hábito' })).toBeInTheDocument();
      expect(screen.getByText('Pollo')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /producto/i })).toBeNull();
      expect(screen.getByLabelText('Cantidad por semana')).toHaveValue(1.5);
      expect(screen.getByLabelText('Unidad')).toHaveValue('kg');
    });

    it('saves the new quantity against the same product', async () => {
      const { emitted } = mountForm({ habit: stored() });

      await fireEvent.update(screen.getByLabelText('Cantidad por semana'), '3');
      await save();

      expect(emitted().save).toEqual([[{ product_id: 3, weekly_quantity: 3, unit: 'kg' }]]);
    });

    it('finds the product in the catalogue when the stored row did not carry it', () => {
      mountForm({ habit: stored({ product: undefined }) });

      expect(screen.getByText('Pollo')).toBeInTheDocument();
    });

    it('still edits a habit whose product cannot be found, under a neutral name', () => {
      mountForm({ habit: stored({ product: undefined, product_id: 77 }), products: [] });

      expect(screen.getByText('Producto #77')).toBeInTheDocument();
    });
  });

  it('opens as a labelled dialog and reports closing', async () => {
    const { emitted } = mountForm();

    expect(screen.getByRole('dialog', { name: 'Declarar hábito' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(emitted().close).toHaveLength(1);
  });

  it('shows the dialog as busy while saving', () => {
    mountForm({ saving: true });

    expect(screen.getByText('Cargando datos...')).toBeInTheDocument();
  });
});
