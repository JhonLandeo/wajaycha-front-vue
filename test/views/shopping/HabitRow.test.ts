import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import HabitRow from '@/views/shopping/components/HabitRow.vue';
import type { IConsumptionHabit } from '@/interfaces/IShopping';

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

const mountRow = (over: Partial<IConsumptionHabit> = {}) =>
  render(
    {
      components: { HabitRow },
      props: ['habit'],
      emits: ['edit', 'remove'],
      template: '<ul><HabitRow :habit="habit" @edit="$emit(\'edit\')" @remove="$emit(\'remove\')" /></ul>'
    },
    { props: { habit: habit(over) }, global: { stubs: { 'v-icon': true } } }
  );

describe('HabitRow', () => {
  it('shows the product and how much is consumed per week', () => {
    mountRow();

    expect(screen.getByText('Pollo')).toBeInTheDocument();
    expect(screen.getByText('1.5 kg por semana')).toBeInTheDocument();
  });

  it('pluralises a countable unit', () => {
    mountRow({ weekly_quantity: '12.000', unit: 'unidad' });

    expect(screen.getByText('12 unidades por semana')).toBeInTheDocument();
  });

  it('falls back to a neutral name when the list did not carry the product', () => {
    mountRow({ product: undefined });

    expect(screen.getByText('Producto #3')).toBeInTheDocument();
  });

  it('asks to edit or delete, naming the product for assistive tech', async () => {
    const { emitted } = mountRow();

    await userEvent.click(screen.getByRole('button', { name: 'Editar Pollo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar Pollo' }));

    expect(emitted().edit).toHaveLength(1);
    expect(emitted().remove).toHaveLength(1);
  });
});
