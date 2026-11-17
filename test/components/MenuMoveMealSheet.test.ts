import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import MenuMoveMealSheet from '@/views/shopping/components/MenuMoveMealSheet.vue';

const days = [
  { date: '2026-11-09', label: 'Lunes', shortDate: '9 nov' },
  { date: '2026-11-10', label: 'Martes', shortDate: '10 nov' },
  { date: '2026-11-11', label: 'Miércoles', shortDate: '11 nov' }
];
const meals = [
  { value: 'breakfast' as const, label: 'Desayuno' },
  { value: 'lunch' as const, label: 'Almuerzo' },
  { value: 'dinner' as const, label: 'Cena' }
];

const renderSheet = () =>
  render(MenuMoveMealSheet, {
    props: {
      days,
      meals,
      initialDate: '2026-11-09',
      initialMeal: 'lunch',
      saving: false,
      error: null
    }
  });

describe('MenuMoveMealSheet', () => {
  it('emite el día destino y la comida', async () => {
    const { emitted } = renderSheet();
    const selects = screen.getAllByRole('combobox');

    await userEvent.selectOptions(selects[2], '2026-11-11');
    await userEvent.click(screen.getByRole('button', { name: 'Mover comida' }));

    expect(emitted().move?.[0]).toEqual(['2026-11-09', '2026-11-11', 'lunch']);
  });

  it('deshabilita el día de origen como destino', () => {
    renderSheet();
    const selects = screen.getAllByRole('combobox');

    expect(within(selects[2]).getByRole('option', { name: 'Lunes 9 nov' })).toBeDisabled();
  });
});
