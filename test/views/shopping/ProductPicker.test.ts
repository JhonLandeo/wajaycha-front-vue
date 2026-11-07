import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import ProductPicker from '@/views/shopping/components/ProductPicker.vue';
import type { IProduct } from '@/interfaces/IShopping';
import { BaseSelectStub } from '../../helpers/BaseSelectStub';

const product = (id: number, name: string, unit: IProduct['unit'] = 'kg'): IProduct => ({
  id,
  user_id: null,
  slug: name.toLowerCase(),
  name,
  unit,
  is_active: true
});

const PRODUCTS = [product(1, 'Arroz'), product(2, 'Aceite', 'l')];

const mountPicker = (over: Record<string, unknown> = {}) => {
  const createProduct = vi.fn();
  const result = render(ProductPicker, {
    props: {
      products: PRODUCTS,
      query: '',
      loading: false,
      error: null,
      creating: false,
      createErrors: {},
      createProduct,
      ...over
    },
    global: { stubs: { BaseSelect: BaseSelectStub, 'v-icon': true } }
  });
  return { ...result, createProduct };
};

describe('ProductPicker', () => {
  describe('search', () => {
    it('lists the products with their unit', () => {
      mountPicker();

      const rows = screen.getAllByRole('button', { name: /Arroz|Aceite/ });

      expect(rows).toHaveLength(2);
      expect(within(rows[0]).getByText('kg')).toBeInTheDocument();
      expect(within(rows[1]).getByText('l')).toBeInTheDocument();
    });

    it('reports what the user types so the owner can filter', async () => {
      const { emitted } = mountPicker();

      await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), 'ar');

      expect(emitted()['update:query'].map((args) => args[0])).toEqual(['a', 'ar']);
    });

    it('emits the product the user taps', async () => {
      const { emitted } = mountPicker();

      await userEvent.click(screen.getByRole('button', { name: /Aceite/ }));

      expect(emitted().pick).toEqual([[PRODUCTS[1]]]);
    });

    it('says nothing matched and offers to create it when the search finds no product', () => {
      mountPicker({ products: [], query: 'quinua' });

      expect(screen.getByText('No encontramos «quinua» en el catálogo.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Crear mío' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Arroz/ })).toBeNull();
    });

    it('does not claim "no match" while the list is still loading', () => {
      mountPicker({ products: [], query: 'quinua', loading: true });

      expect(screen.getByText('Cargando productos…')).toBeInTheDocument();
      expect(screen.queryByText(/No encontramos/)).toBeNull();
    });

    it('shows a load failure with a retry', async () => {
      const { emitted } = mountPicker({ products: [], error: 'No pudimos cargar los productos.' });

      expect(screen.getByText('No pudimos cargar los productos.')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

      expect(emitted().retry).toHaveLength(1);
    });

    it('lets the user back out to the form', async () => {
      const { emitted } = mountPicker();

      await userEvent.click(screen.getByRole('button', { name: 'Volver' }));

      expect(emitted().cancel).toHaveLength(1);
    });
  });

  describe('create my own', () => {
    const openCreate = async (over: Record<string, unknown> = {}) => {
      const mounted = mountPicker(over);
      await userEvent.click(screen.getByRole('button', { name: 'Crear mío' }));
      return mounted;
    };

    it('opens prefilled with what the user was searching for', async () => {
      await openCreate({ query: 'quinua', products: [] });

      expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveValue('quinua');
    });

    it('offers exactly the seven units of the catalogue', async () => {
      await openCreate();

      const options = within(screen.getByRole('combobox', { name: 'Unidad' })).getAllByRole('option');

      expect(options.map((option) => option.getAttribute('value'))).toEqual([
        'kg', 'g', 'l', 'ml', 'unidad', 'atado', 'paquete'
      ]);
    });

    it('sends the name and unit, and emits the product it came back with', async () => {
      const created = product(9, 'Quinua');
      const { emitted, createProduct } = await openCreate({ query: 'quinua', products: [] });
      createProduct.mockResolvedValue(created);

      await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Unidad' }), 'g');
      await userEvent.click(screen.getByRole('button', { name: 'Crear' }));

      expect(createProduct).toHaveBeenCalledWith({ name: 'quinua', unit: 'g' });
      expect(emitted().pick).toEqual([[created]]);
    });

    it('creates on Enter from the name field instead of submitting the dialog', async () => {
      const { createProduct } = await openCreate({ query: 'quinua', products: [] });
      createProduct.mockResolvedValue(product(9, 'Quinua'));

      await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), '{Enter}');

      expect(createProduct).toHaveBeenCalledTimes(1);
    });

    it('stays open and shows the API error under the field when creation fails', async () => {
      const { emitted, createProduct } = await openCreate({
        query: 'arroz',
        createErrors: { name: 'Ya existe un producto con ese nombre en tu catálogo.' }
      });
      createProduct.mockResolvedValue(null);

      await userEvent.click(screen.getByRole('button', { name: 'Crear' }));

      expect(screen.getByText('Ya existe un producto con ese nombre en tu catálogo.')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Nombre' })).toBeInTheDocument();
      expect(emitted().pick).toBeUndefined();
    });

    it('shows a general error that belongs to no field', async () => {
      await openCreate({ createErrors: { _: 'No pudimos crear el producto. Intenta de nuevo.' } });

      expect(screen.getByRole('alert')).toHaveTextContent('No pudimos crear el producto. Intenta de nuevo.');
    });

    it('blocks a second submit while creating', async () => {
      await openCreate({ creating: true });

      expect(screen.getByRole('button', { name: 'Creando…' })).toBeDisabled();
    });

    it('goes back to the search without creating anything', async () => {
      const { createProduct } = await openCreate();

      await userEvent.click(screen.getByRole('button', { name: 'Volver a la búsqueda' }));

      expect(screen.getByRole('searchbox', { name: 'Buscar producto' })).toBeInTheDocument();
      expect(createProduct).not.toHaveBeenCalled();
    });
  });
});
