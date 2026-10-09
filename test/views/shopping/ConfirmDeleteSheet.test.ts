import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import ConfirmDeleteSheet from '@/views/shopping/components/ConfirmDeleteSheet.vue';

const mountSheet = (over: Record<string, unknown> = {}) =>
  render(ConfirmDeleteSheet, {
    props: { title: '¿Eliminar Arroz de tu despensa?', description: 'No se puede deshacer.', busy: false, ...over }
  });

describe('ConfirmDeleteSheet', () => {
  it('asks the question it was given as a labelled sheet', () => {
    mountSheet();

    expect(screen.getByRole('dialog', { name: '¿Eliminar Arroz de tu despensa?' })).toBeInTheDocument();
    expect(screen.getByText('No se puede deshacer.')).toBeInTheDocument();
  });

  it('emits confirm only when the user confirms', async () => {
    const { emitted } = mountSheet();
    expect(emitted().confirm).toBeUndefined();

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(emitted().confirm).toHaveLength(1);
  });

  it('emits close and no confirm when the user cancels', async () => {
    const { emitted } = mountSheet();

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(emitted().close).toHaveLength(1);
    expect(emitted().confirm).toBeUndefined();
  });

  it('disables the confirm while the delete is in flight', () => {
    mountSheet({ busy: true });

    expect(screen.getByRole('button', { name: 'Eliminando…' })).toBeDisabled();
  });
});
