import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import MenuDaySwapSheet from '@/views/shopping/components/MenuDaySwapSheet.vue';

const days = [
  { date: '2026-11-09', label: 'Lunes', shortDate: '9 nov' },
  { date: '2026-11-10', label: 'Martes', shortDate: '10 nov' },
  { date: '2026-11-11', label: 'Miércoles', shortDate: '11 nov' }
];

const renderSheet = (initialDate = '2026-11-09') =>
  render(MenuDaySwapSheet, {
    props: { days, initialDate, saving: false, error: null }
  });

describe('MenuDaySwapSheet', () => {
  it('emite los dos días elegidos', async () => {
    const { emitted } = renderSheet();
    const selects = screen.getAllByRole('combobox');

    await userEvent.selectOptions(selects[1], '2026-11-11');
    await userEvent.click(screen.getByRole('button', { name: 'Intercambiar días' }));

    expect(emitted().swap?.[0]).toEqual(['2026-11-09', '2026-11-11']);
  });

  it('no permite elegir el mismo día', async () => {
    renderSheet();
    const selects = screen.getAllByRole('combobox');

    await userEvent.selectOptions(selects[1], '2026-11-09');

    expect(screen.getByRole('button', { name: 'Intercambiar días' })).toBeDisabled();
    expect(screen.getByText('Elige dos días distintos.')).toBeInTheDocument();
  });

  it('muestra el error del backend', () => {
    render(MenuDaySwapSheet, {
      props: {
        days,
        initialDate: '2026-11-09',
        saving: false,
        error: 'No puedes intercambiar días con comidas cocinadas.'
      }
    });

    expect(screen.getByText('No puedes intercambiar días con comidas cocinadas.')).toBeInTheDocument();
  });
});
