import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import PantryItemRow from '@/views/shopping/components/PantryItemRow.vue';
import type { IPantryItem } from '@/interfaces/IShopping';

const item = (over: Partial<IPantryItem> = {}): IPantryItem => ({
  id: 1,
  user_id: 4,
  product_id: 3,
  quantity: '2.500',
  unit: 'kg',
  acquisition_source: 'gift',
  acquired_on: '2026-10-05T00:00:00.000000Z',
  expires_on: null,
  note: null,
  product: { id: 3, user_id: null, slug: 'arroz', name: 'Arroz', unit: 'kg', is_active: true },
  ...over
});

const mountRow = (over: Partial<IPantryItem> = {}, today = '2026-10-08') =>
  render(
    {
      components: { PantryItemRow },
      props: ['item', 'today'],
      emits: ['edit', 'remove'],
      template: '<ul><PantryItemRow :item="item" :today="today" @edit="$emit(\'edit\')" @remove="$emit(\'remove\')" /></ul>'
    },
    { props: { item: item(over), today }, global: { stubs: { 'v-icon': true } } }
  );

describe('PantryItemRow', () => {
  it('shows the product, the quantity with its unit and how it was acquired', () => {
    mountRow();

    expect(screen.getByText('Arroz')).toBeInTheDocument();
    expect(screen.getByText('2.5 kg · Regalo')).toBeInTheDocument();
  });

  it('falls back to a neutral name when the list did not carry the product', () => {
    mountRow({ product: undefined });

    expect(screen.getByText('Producto #3')).toBeInTheDocument();
  });

  it('shows a future expiry as a date, with no expired marker', () => {
    mountRow({ expires_on: '2026-10-12T00:00:00.000000Z' });

    expect(screen.getByText('Vence el 12/10')).toBeInTheDocument();
    expect(screen.queryByText('vencido')).toBeNull();
  });

  it('keeps an expired item listed, marked "vencido" with its date', () => {
    mountRow({ expires_on: '2026-10-07T00:00:00.000000Z' });

    expect(screen.getByText('Arroz')).toBeInTheDocument();
    expect(screen.getByText('vencido')).toBeInTheDocument();
    expect(screen.getByText('Venció el 07/10')).toBeInTheDocument();
  });

  it('does not mark an item that expires today', () => {
    mountRow({ expires_on: '2026-10-08' });

    expect(screen.queryByText('vencido')).toBeNull();
    expect(screen.getByText('Vence el 08/10')).toBeInTheDocument();
  });

  it('says nothing about expiry for an item without one', () => {
    mountRow({ expires_on: null });

    expect(screen.queryByText(/Vence|Venció/)).toBeNull();
  });

  it('asks to edit or delete, naming the product for assistive tech', async () => {
    const { emitted } = mountRow();

    await userEvent.click(screen.getByRole('button', { name: 'Editar Arroz' }));
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar Arroz' }));

    expect(emitted().edit).toHaveLength(1);
    expect(emitted().remove).toHaveLength(1);
  });
});
