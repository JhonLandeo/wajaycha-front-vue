import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/vue';
import { flushPromises } from '@vue/test-utils';
import userEvent from '@testing-library/user-event';
import type { IParetoCategory } from '@/interfaces/IPareto';

/**
 * La tarjeta despues de que `budget_period` existe.
 *
 * Una banda contesta dos preguntas distintas con la misma tarjeta. El REPARTO
 * ("Configurado: X%") cuenta los sobres anuales a un doceavo, porque S/ 1200 al año
 * son S/ 100 al mes de tu asignacion. El RITMO (la barra) los deja afuera, porque un
 * sobre se consume a saltos y promediarlo contra un mes produce una advertencia sobre
 * un presupuesto que nadie paso.
 *
 * Estos tests cubren la mitad visual de esa separacion: que los sobres se listen
 * aparte, que se midan contra si mismos y no contra la banda, y que editarlos no
 * confunda el monto anual con uno mensual.
 */

const update = vi.fn();

vi.mock('@/repositories/CategoryRepository', () => ({
  default: {
    update: (...args: unknown[]) => update(...args)
  }
}));

vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() })
}));

import ParetoCard from '@/views/pareto/components/ParetoCard.vue';

const category = (over: Partial<IParetoCategory> & { id: number; name: string }): IParetoCategory => ({
  monthly_budget: 0,
  budget_period: 'monthly',
  budget_in_window: 0,
  spent: 0,
  type: 'expense',
  ...over
});

const renderCard = (categories: IParetoCategory[], over: Record<string, unknown> = {}) =>
  render(ParetoCard, {
    props: {
      id: 1,
      name: 'Necesidades',
      percentage: 50,
      actualPercentage: 48,
      budget: 2400,
      spent: 1890,
      percentageSpent: 78,
      categories,
      ...over
    },
    global: {
      stubs: {
        // vuedraggable no renderiza nada util en jsdom; el stub reproduce lo unico
        // que importa aca: expandir el slot `item` una vez por elemento.
        draggable: {
          props: ['modelValue'],
          template:
            '<div><template v-for="element in modelValue" :key="element.id">' +
            '<slot name="item" :element="element" /></template><slot name="footer" /></div>'
        },
        'v-icon': true
      }
    }
  });

const comida = category({
  id: 10,
  name: 'Comida',
  monthly_budget: 400,
  budget_in_window: 400,
  spent: 300
});

const salud = category({
  id: 20,
  name: 'Salud',
  monthly_budget: 1200,
  budget_period: 'yearly',
  budget_in_window: 1200,
  spent: 340
});

describe('ParetoCard — sobres anuales', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lista los sobres anuales aparte de las categorias mensuales', () => {
    renderCard([comida, salud]);

    expect(screen.getByText('1 categorías mensuales')).toBeTruthy();
    expect(screen.getByText('1 sobres anuales')).toBeTruthy();
  });

  it('no dibuja la seccion de sobres cuando la banda no tiene ninguno', () => {
    renderCard([comida]);

    expect(screen.queryByText(/sobres anuales/)).toBeNull();
  });

  it('esconde las categorias sin presupuesto hasta pedirlas', async () => {
    const sinPresupuesto = category({ id: 30, name: 'Café', spent: 50 });

    renderCard([comida, sinPresupuesto]);

    expect(screen.getByText('1 categorías mensuales')).toBeTruthy();
    expect(screen.queryByText('Sin presupuesto')).toBeNull();
    expect(screen.getByRole('button', { name: /Agregar/ }).textContent).toContain('50.00');

    await userEvent.click(screen.getByRole('button', { name: /Agregar/ }));

    expect(screen.getByText('Sin presupuesto')).toBeTruthy();
  });

  it('mide el sobre contra si mismo y no contra la banda', () => {
    renderCard([comida, salud]);

    // El monto anual del sobre (1200) y no el presupuesto de la banda (2400):
    // mezclarlos era el numero sin sentido que esta separacion evita.
    const line = screen.getByTitle('Editar el monto anual de Salud').textContent ?? '';
    expect(line).toMatch(/1,200/);
    expect(line).not.toMatch(/2,400/);
    expect(screen.getByText('del sobre')).toBeTruthy();
  });

  it('muestra el consumo del sobre contra su monto anual', () => {
    renderCard([comida, salud]);

    // Contra los digitos, no contra el formato: afirmar sobre la salida de Intl ata
    // el test a la version de ICU del runner y no a lo que el usuario lee.
    const line = screen.getByTitle('Editar el monto anual de Salud').textContent ?? '';
    expect(line).toMatch(/340/);
    expect(line).toMatch(/1,200/);
  });

  it('emite la categoria elegida para ver sus movimientos', async () => {
    const { emitted } = renderCard([comida]);

    await userEvent.click(screen.getByTitle('Ver movimientos de Comida'));

    expect(emitted()['view-transactions']).toEqual([[comida]]);
  });

  it('calcula el porcentaje del grupo de una mensual sobre el presupuesto de la ventana', () => {
    // Ventana de un año: la mensual de S/ 400 pesa S/ 4800, y la banda 4800.
    const anual = category({
      id: 10,
      name: 'Comida',
      monthly_budget: 400,
      budget_in_window: 4800,
      spent: 1200
    });

    renderCard([anual], { budget: 4800 });

    expect(screen.getByText('100.0%')).toBeTruthy();
    expect(screen.getByText('del grupo')).toBeTruthy();
  });
});

describe('ParetoCard — edicion inline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('etiqueta el monto de un sobre como anual y lo siembra crudo', async () => {
    renderCard([salud], { budget: 0 });

    await userEvent.click(screen.getByTitle('Editar el monto anual de Salud'));

    await flushPromises();
    const input = screen.getByLabelText('Presupuesto anual');
    // El monto CRUDO de la columna, no el de la ventana: es lo que se reescribe.
    expect((input as HTMLInputElement).value).toBe('1200');
    expect(screen.getByText('al año')).toBeTruthy();
  });

  it('etiqueta el monto de una mensual como mensual', async () => {
    renderCard([comida]);

    await userEvent.click(screen.getByTitle('Editar el presupuesto mensual de Comida'));

    await flushPromises();
    expect(screen.getByLabelText('Presupuesto mensual')).toBeTruthy();
    expect(screen.getByText('al mes')).toBeTruthy();
  });

  it('guarda sin mandar budget_period, para no pisar el periodo del sobre', async () => {
    update.mockResolvedValue({ data: {} });
    renderCard([salud], { budget: 0 });

    await userEvent.click(screen.getByTitle('Editar el monto anual de Salud'));
    await flushPromises();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await flushPromises();

    expect(update).toHaveBeenCalledTimes(1);

    const payload = update.mock.calls[0][1];
    expect(payload).not.toHaveProperty('budget_period');
    expect(payload.monthly_budget).toBe(1200);
  });
});
