import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import PantryItemForm from '@/views/shopping/components/PantryItemForm.vue';
import type { IPantryItem, IProduct } from '@/interfaces/IShopping';
import { BaseSelectStub } from '../../helpers/BaseSelectStub';

const ARROZ: IProduct = { id: 3, user_id: null, slug: 'arroz', name: 'Arroz', unit: 'kg', is_active: true };
const ACEITE: IProduct = { id: 4, user_id: null, slug: 'aceite', name: 'Aceite', unit: 'l', is_active: true };

const stored = (over: Partial<IPantryItem> = {}): IPantryItem => ({
  id: 1,
  user_id: 4,
  product_id: 3,
  quantity: '2.500',
  unit: 'kg',
  acquisition_source: 'gift',
  acquired_on: '2026-10-05T00:00:00.000000Z',
  expires_on: '2026-10-20T00:00:00.000000Z',
  note: null,
  product: ARROZ,
  ...over
});

const mountForm = (over: Record<string, unknown> = {}) => {
  const createProduct = vi.fn();
  const result = render(PantryItemForm, {
    props: {
      item: null,
      products: [ARROZ, ACEITE],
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
    global: { stubs: { BaseSelect: BaseSelectStub, 'v-icon': true } }
  });
  return { ...result, createProduct };
};

const pickProduct = async (name: string) => {
  await userEvent.click(screen.getByRole('button', { name: /Elegir producto|Cambiar producto/ }));
  await userEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
};

const save = () => userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

describe('PantryItemForm', () => {
  describe('adding', () => {
    it('opens as a full dialog asking for the product first', () => {
      mountForm();

      expect(screen.getByRole('dialog', { name: 'Agregar a la despensa' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Elegir producto' })).toBeInTheDocument();
    });

    it('refuses to save without a product and sends nothing', async () => {
      const { emitted } = mountForm();

      await save();

      expect(screen.getByText('Elige un producto.')).toBeInTheDocument();
      expect(emitted().save).toBeUndefined();
    });

    it('swaps to the picker, and back with the chosen product and its fixed unit', async () => {
      mountForm();

      await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
      expect(screen.getByRole('searchbox', { name: 'Buscar producto' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull();

      await userEvent.click(screen.getByRole('button', { name: /Aceite/ }));

      expect(screen.getByRole('button', { name: 'Cambiar producto: Aceite' })).toBeInTheDocument();
      expect(screen.getByText('Unidad: l')).toBeInTheDocument();
      expect(screen.getByLabelText('Cantidad (l)')).toBeInTheDocument();
    });

    it.each([
      ['empty', ''],
      ['zero', '0'],
      ['negative', '-2']
    ])('shows an inline error and sends nothing when the quantity is %s', async (_label, value) => {
      const { emitted } = mountForm();
      await pickProduct('Arroz');
      if (value !== '') {
        // Set directly: user-event drops a leading minus typed into a number input.
        await fireEvent.update(screen.getByLabelText('Cantidad (kg)'), value);
      }

      await save();

      expect(screen.getByText('Ingresa una cantidad mayor que 0.')).toBeInTheDocument();
      expect(emitted().save).toBeUndefined();
    });

    it('emits the payload with the product unit, purchased by default and no expiry', async () => {
      const { emitted } = mountForm();
      await pickProduct('Arroz');
      await userEvent.type(screen.getByLabelText('Cantidad (kg)'), '2.5');

      await save();

      expect(emitted().save).toEqual([
        [{ product_id: 3, quantity: 2.5, unit: 'kg', acquisition_source: 'purchased', expires_on: null }]
      ]);
    });

    it('sends the chosen source and expiry', async () => {
      const { emitted } = mountForm();
      await pickProduct('Aceite');
      await userEvent.type(screen.getByLabelText('Cantidad (l)'), '1');
      await userEvent.selectOptions(screen.getByLabelText('Cómo lo conseguiste'), 'harvested');
      await userEvent.type(screen.getByLabelText('Vence (opcional)'), '2026-11-02');

      await save();

      expect(emitted().save).toEqual([
        [{ product_id: 4, quantity: 1, unit: 'l', acquisition_source: 'harvested', expires_on: '2026-11-02' }]
      ]);
    });

    it('paints the API errors under their fields', () => {
      mountForm({
        serverErrors: {
          unit: 'La unidad no coincide con la unidad canonica del producto.',
          quantity: 'El campo quantity debe ser numérico.'
        }
      });

      expect(screen.getByText('La unidad no coincide con la unidad canonica del producto.')).toBeInTheDocument();
      expect(screen.getByText('El campo quantity debe ser numérico.')).toBeInTheDocument();
    });

    it('creates a product of its own from the picker and selects it', async () => {
      const mine: IProduct = { id: 9, user_id: 4, slug: null, name: 'Quinua', unit: 'kg', is_active: true };
      const { createProduct } = mountForm();
      createProduct.mockResolvedValue(mine);

      await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
      await userEvent.click(screen.getByRole('button', { name: 'Crear mío' }));
      await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Quinua');
      await userEvent.click(screen.getByRole('button', { name: 'Crear' }));

      expect(createProduct).toHaveBeenCalledWith({ name: 'Quinua', unit: 'kg' });
      expect(screen.getByRole('button', { name: 'Cambiar producto: Quinua' })).toBeInTheDocument();
    });

    it('backs out of the picker without choosing', async () => {
      mountForm();

      await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
      await userEvent.click(screen.getByRole('button', { name: 'Volver' }));

      expect(screen.getByRole('button', { name: 'Elegir producto' })).toBeInTheDocument();
    });

    it('relays the search text and retries to the owner', async () => {
      const { emitted } = mountForm({ catalogueError: 'No pudimos cargar los productos.', products: [] });

      await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
      await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), 'a');
      await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

      expect(emitted()['update:query']).toEqual([['a']]);
      expect(emitted().retry).toHaveLength(1);
    });

    it('does not submit the dialog when Enter is pressed while picking', async () => {
      const { emitted } = mountForm();

      await userEvent.click(screen.getByRole('button', { name: 'Elegir producto' }));
      await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), '{Enter}');

      expect(emitted().save).toBeUndefined();
      expect(screen.getByRole('searchbox', { name: 'Buscar producto' })).toBeInTheDocument();
    });

    it('reports closing to the owner', async () => {
      const { emitted } = mountForm();

      await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

      expect(emitted().close).toHaveLength(1);
    });
  });

  describe('editing', () => {
    it('starts from the stored values', () => {
      mountForm({ item: stored() });

      expect(screen.getByRole('dialog', { name: 'Editar item de la despensa' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cambiar producto: Arroz' })).toBeInTheDocument();
      expect(screen.getByLabelText('Cantidad (kg)')).toHaveValue(2.5);
      expect(screen.getByLabelText('Cómo lo conseguiste')).toHaveValue('gift');
      expect(screen.getByLabelText('Vence (opcional)')).toHaveValue('2026-10-20');
    });

    it('can clear the expiry, which the API reads as null', async () => {
      const { emitted } = mountForm({ item: stored() });

      await userEvent.clear(screen.getByLabelText('Vence (opcional)'));
      await save();

      expect(emitted().save).toEqual([
        [{ product_id: 3, quantity: 2.5, unit: 'kg', acquisition_source: 'gift', expires_on: null }]
      ]);
    });

    it('finds the product in the catalogue when the stored row did not carry it', () => {
      mountForm({ item: stored({ product: undefined }) });

      expect(screen.getByRole('button', { name: 'Cambiar producto: Arroz' })).toBeInTheDocument();
    });

    it('still edits an item whose product cannot be found, keeping its unit', async () => {
      const { emitted } = mountForm({ item: stored({ product: undefined, product_id: 77 }), products: [] });

      expect(screen.getByRole('button', { name: 'Cambiar producto: Producto #77' })).toBeInTheDocument();
      await save();

      expect(emitted().save).toEqual([
        [{ product_id: 77, quantity: 2.5, unit: 'kg', acquisition_source: 'gift', expires_on: '2026-10-20' }]
      ]);
    });
  });

  it('shows the dialog as busy while saving', () => {
    mountForm({ saving: true });

    expect(screen.getByText('Cargando datos...')).toBeInTheDocument();
  });
});
