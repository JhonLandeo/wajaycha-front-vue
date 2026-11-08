import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';

const store = vi.fn();
const addVersion = vi.fn();
const close = vi.fn();

vi.mock('@/repositories/IncomeSourceRepository', () => ({
  default: {
    store: (...args: unknown[]) => store(...args),
    addVersion: (...args: unknown[]) => addVersion(...args),
    close: (...args: unknown[]) => close(...args)
  }
}));

vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() })
}));

import IncomeSourceCreateForm from '@/views/income/components/IncomeSourceCreateForm.vue';
import IncomeSourceVersionForm from '@/views/income/components/IncomeSourceVersionForm.vue';
import IncomeSourceCloseForm from '@/views/income/components/IncomeSourceCloseForm.vue';
import type { IIncomeSource } from '@/interfaces/IIncomeSource';
import { BaseSelectStub } from '../../helpers/BaseSelectStub';

const source: IIncomeSource = {
  id: 1,
  name: 'Sueldo',
  kind: 'salary',
  kind_label: 'Sueldo',
  versions: [{ id: 1, amount: '3416.00', effective_from: '2026-01-01', effective_to: null }]
};

const renderCreate = () => render(IncomeSourceCreateForm, {
  global: { stubs: { BaseSelect: BaseSelectStub } }
});

const renderVersion = () => render(IncomeSourceVersionForm, {
  props: { source }
});

const renderClose = () => render(IncomeSourceCloseForm, {
  props: { source }
});

describe('IncomeSourceCreateForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra los errores y no llama al backend con el formulario vacío', async () => {
    renderCreate();

    await userEvent.click(screen.getByRole('button', { name: 'Agregar fuente' }));

    expect(await screen.findByText('El nombre es obligatorio')).toBeTruthy();
    expect(screen.getByText('El monto debe ser mayor a 0')).toBeTruthy();
    expect(store).not.toHaveBeenCalled();
  });

  it('envía el nombre sin espacios y el monto declarado', async () => {
    store.mockResolvedValue({ data: {} });
    renderCreate();

    await userEvent.type(screen.getByLabelText('Nombre'), '  Negocio  ');
    await userEvent.clear(screen.getByLabelText('Monto mensual'));
    await userEvent.type(screen.getByLabelText('Monto mensual'), '500');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar fuente' }));

    await waitFor(() =>
      expect(store).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Negocio',
        amount: 500,
        kind: 'salary'
      }))
    );
  });

  it('pinta el 422 del backend debajo del campo', async () => {
    store.mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 422,
        data: { errors: { name: ['Ya existe una fuente con ese nombre.'] } }
      }
    });
    renderCreate();

    await userEvent.type(screen.getByLabelText('Nombre'), 'Sueldo');
    await userEvent.clear(screen.getByLabelText('Monto mensual'));
    await userEvent.type(screen.getByLabelText('Monto mensual'), '3416');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar fuente' }));

    expect(await screen.findByText('Ya existe una fuente con ese nombre.')).toBeTruthy();
  });
});

describe('IncomeSourceVersionForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no envía un monto vacío', async () => {
    renderVersion();

    await userEvent.clear(screen.getByLabelText('Nuevo monto'));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar monto' }));

    expect(await screen.findByText(/El monto es obligatorio|Monto inválido/)).toBeTruthy();
    expect(addVersion).not.toHaveBeenCalled();
  });

  it('envía el nuevo monto y el mes de vigencia', async () => {
    addVersion.mockResolvedValue({ data: {} });
    renderVersion();

    await userEvent.clear(screen.getByLabelText('Nuevo monto'));
    await userEvent.type(screen.getByLabelText('Nuevo monto'), '4000');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar monto' }));

    await waitFor(() =>
      expect(addVersion).toHaveBeenCalledWith(1, expect.objectContaining({ amount: 4000 }))
    );
  });
});

describe('IncomeSourceCloseForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('envía el mes de cierre', async () => {
    close.mockResolvedValue({ data: {} });
    renderClose();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar cierre' }));

    await waitFor(() =>
      expect(close).toHaveBeenCalledWith(1, expect.objectContaining({ effective_to: expect.any(String) }))
    );
  });
});
