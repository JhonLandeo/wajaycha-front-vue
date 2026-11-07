import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';

/**
 * El selector de periodo del presupuesto.
 *
 * El monto vive en un solo campo (`monthly_budget`) en los dos casos, asi que la
 * etiqueta es lo unico que separa S/ 1200 al mes de S/ 1200 al año. Un usuario
 * que carga un sobre anual creyendo que puso un presupuesto mensual termina con
 * el coach avisandole cosas falsas todo el año, que es exactamente el defecto
 * que esta columna vino a cerrar.
 */

const show = vi.fn();
const store = vi.fn();
const update = vi.fn();

vi.mock('@/repositories/CategoryRepository', () => ({
  default: {
    show: (...args: unknown[]) => show(...args),
    store: (...args: unknown[]) => store(...args),
    update: (...args: unknown[]) => update(...args)
  }
}));

vi.mock('@/repositories/ParetoClassificationRepository', () => ({
  default: { all: () => Promise.resolve({ data: [{ id: 7, name: 'Vital' }] }) }
}));

vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() })
}));

import EditOrCreateCategoryModal from '@/views/category/components/EditOrCreateCategoryModal.vue';
import { BaseSelectStub } from '../../helpers/BaseSelectStub';

const renderModal = (typeAction: 'create' | 'edit' = 'create', categoryId = 0) =>
  render(EditOrCreateCategoryModal, {
    props: { categoryId, typeAction },
    global: {
      stubs: {
        // El Modal real trae el boton de confirmar y emite `ok`; el stub lo reproduce.
        Modal: { template: '<div><slot name="body" /><button @click="$emit(\'ok\')">Guardar</button></div>' },
        BaseSelect: BaseSelectStub,
        'v-icon': true
      }
    }
  });

describe('EditOrCreateCategoryModal — periodo del presupuesto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('arranca en mensual y etiqueta el monto como mensual', async () => {
    renderModal();

    await waitFor(() => expect(screen.getByLabelText('Periodo del presupuesto')).toBeTruthy());
    expect((screen.getByLabelText('Periodo del presupuesto') as HTMLSelectElement).value).toBe('monthly');
    expect(screen.getByLabelText('Presupuesto mensual')).toBeTruthy();
  });

  it('cambia la etiqueta del monto al elegir anual', async () => {
    renderModal();
    await waitFor(() => expect(screen.getByLabelText('Periodo del presupuesto')).toBeTruthy());

    await userEvent.selectOptions(screen.getByLabelText('Periodo del presupuesto'), 'yearly');

    expect(screen.getByLabelText('Presupuesto anual')).toBeTruthy();
    expect(screen.queryByLabelText('Presupuesto mensual')).toBeNull();
  });

  it('oculta el periodo en una categoria de ingreso', async () => {
    renderModal();
    await waitFor(() => expect(screen.getByLabelText('Periodo del presupuesto')).toBeTruthy());

    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'income');

    // Un sobre anual solo tiene sentido en un gasto: el coach nunca evalua ingresos.
    expect(screen.queryByLabelText('Periodo del presupuesto')).toBeNull();
  });

  it('vuelve a mensual si el usuario elige anual y despues cambia a ingreso', async () => {
    renderModal();
    await waitFor(() => expect(screen.getByLabelText('Periodo del presupuesto')).toBeTruthy());

    await userEvent.selectOptions(screen.getByLabelText('Periodo del presupuesto'), 'yearly');
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'income');
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'expense');

    // Sin el watch, el 'yearly' sobrevive escondido y viaja al backend.
    expect((screen.getByLabelText('Periodo del presupuesto') as HTMLSelectElement).value).toBe('monthly');
  });

  it('carga el periodo guardado al editar', async () => {
    show.mockResolvedValue({
      data: {
        id: 3,
        name: 'Salud',
        monthly_budget: 1200,
        budget_period: 'yearly',
        pareto_classification_id: 7,
        type: 'expense'
      }
    });

    renderModal('edit', 3);

    await waitFor(() =>
      expect((screen.getByLabelText('Periodo del presupuesto') as HTMLSelectElement).value).toBe('yearly')
    );
    expect(screen.getByLabelText('Presupuesto anual')).toBeTruthy();
  });

  it('trata como mensual una categoria guardada antes de que existiera la columna', async () => {
    show.mockResolvedValue({
      data: {
        id: 4,
        name: 'Comida',
        monthly_budget: 400,
        pareto_classification_id: 7,
        type: 'expense'
      }
    });

    renderModal('edit', 4);

    await waitFor(() =>
      expect((screen.getByLabelText('Periodo del presupuesto') as HTMLSelectElement).value).toBe('monthly')
    );
  });

  it('manda el periodo elegido al crear', async () => {
    store.mockResolvedValue({ data: {} });
    renderModal();
    await waitFor(() => expect(screen.getByLabelText('Periodo del presupuesto')).toBeTruthy());

    await userEvent.type(screen.getByLabelText('Nombre'), 'Salud');
    await userEvent.clear(screen.getByLabelText('Presupuesto mensual'));
    await userEvent.type(screen.getByLabelText('Presupuesto mensual'), '1200');
    await userEvent.selectOptions(screen.getByLabelText('Periodo del presupuesto'), 'yearly');
    await userEvent.selectOptions(screen.getByLabelText('Clasificacion pareto'), '7');

    await userEvent.click(screen.getByText('Guardar'));

    await waitFor(() =>
      expect(store).toHaveBeenCalledWith(expect.objectContaining({ budget_period: 'yearly' }))
    );
  });
});

describe('EditOrCreateCategoryModal — clasificacion pareto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * La banda vive en `category_pareto_assignments` desde que se desacoplo de
   * `categories`, y el `show` dejo de devolverla. El select abria vacio sobre una
   * categoria que si tenia banda, y la validacion de yup entonces bloqueaba
   * cualquier edicion de un gasto hasta volver a elegirla a mano.
   */
  it('preselecciona la banda guardada al editar', async () => {
    show.mockResolvedValue({
      data: {
        id: 5,
        name: 'Comida',
        monthly_budget: 400,
        budget_period: 'monthly',
        pareto_classification_id: 7,
        type: 'expense'
      }
    });

    renderModal('edit', 5);

    await waitFor(() =>
      expect((screen.getByLabelText('Clasificacion pareto') as HTMLSelectElement).value).toBe('7')
    );
  });

  it('guarda un gasto sin volver a elegir la banda', async () => {
    show.mockResolvedValue({
      data: {
        id: 5,
        name: 'Comida',
        monthly_budget: 400,
        budget_period: 'monthly',
        pareto_classification_id: 7,
        type: 'expense'
      }
    });
    update.mockResolvedValue({ data: {} });

    renderModal('edit', 5);
    await waitFor(() =>
      expect((screen.getByLabelText('Clasificacion pareto') as HTMLSelectElement).value).toBe('7')
    );

    await userEvent.click(screen.getByText('Guardar'));

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(5, expect.objectContaining({
        name: 'Comida',
        pareto_classification_id: 7
      }))
    );
  });
});
