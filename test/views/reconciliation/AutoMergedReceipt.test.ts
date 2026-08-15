import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import AutoMergedReceipt from '@/views/reconciliation/components/AutoMergedReceipt.vue';
import type { IReconciliationCandidate } from '@/interfaces/IReconciliation';

const pairFor = (id: number, description: string): IReconciliationCandidate => ({
  id,
  detected_at: '2026-08-12T14:00:00.000Z',
  transaction: {
    id: id * 10,
    amount: '40.00',
    type_transaction: 'expense',
    date_operation: '2026-08-10T19:30:06.000Z',
    source_type: 'import_app',
    description: 'ROSA QUISPE MAMANI',
    message: null
  },
  candidate: {
    id: id * 10 + 1,
    amount: '40.00',
    type_transaction: 'expense',
    date_operation: '2026-08-10T19:30:00.000Z',
    source_type: 'import_statement',
    description,
    message: null
  }
});

const renderReceipt = (candidates: IReconciliationCandidate[], resolvingIds: number[] = []) =>
  render(AutoMergedReceipt, {
    props: { candidates, resolvingIds },
    global: { stubs: { 'v-icon': true } }
  });

describe('AutoMergedReceipt', () => {
  it('resume cuántos unificó sin mostrar ninguna tarjeta', () => {
    renderReceipt([pairFor(1, 'pollería del jirón'), pairFor(2, 'PANA BODE a 060684')]);

    // ESTE es el caso. Un acierto del sistema no debería cobrarle atención al
    // usuario: con decenas de unificaciones, una tarjeta por par convertía la
    // pantalla en una pared de cosas por revisar donde no había ninguna.
    expect(screen.getByRole('button', { name: /unificamos 2 movimientos/i })).toBeInTheDocument();
    expect(screen.queryByText('pollería del jirón')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sepáralos/i })).not.toBeInTheDocument();
  });

  it('concuerda el resumen cuando unificó uno solo', () => {
    renderReceipt([pairFor(1, 'pollería del jirón')]);

    expect(screen.getByRole('button', { name: /unificamos 1 movimiento que llegó/i })).toBeInTheDocument();
  });

  it('muestra el detalle cuando el usuario lo pide', async () => {
    renderReceipt([pairFor(1, 'pollería del jirón')]);

    await userEvent.click(screen.getByRole('button', { name: /unificamos/i }));

    expect(screen.getByText('pollería del jirón')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sepáralos/i })).toBeInTheDocument();
  });

  it('avisa si el detalle está abierto o cerrado', async () => {
    renderReceipt([pairFor(1, 'pollería del jirón')]);

    const toggle = screen.getByRole('button', { name: /unificamos/i });

    // El estado plegado tiene que ser legible sin ver la pantalla, o el resumen
    // se vuelve un texto sin salida para quien usa lector.
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('emite el par que el usuario quiere separar', async () => {
    const { emitted } = renderReceipt([pairFor(7, 'pollería del jirón')]);

    await userEvent.click(screen.getByRole('button', { name: /unificamos/i }));
    await userEvent.click(screen.getByRole('button', { name: /sepáralos/i }));

    expect(emitted().undo).toEqual([[7]]);
  });

  it('desactiva sólo la tarjeta que está resolviéndose', async () => {
    renderReceipt([pairFor(1, 'pollería del jirón'), pairFor(2, 'PANA BODE a 060684')], [1]);

    await userEvent.click(screen.getByRole('button', { name: /unificamos/i }));

    const [primera, segunda] = screen.getAllByRole('button', { name: /sepáralos/i });

    // Un booleano único bloquearía la lista entera mientras una sola responde.
    expect(primera).toBeDisabled();
    expect(segunda).toBeEnabled();
  });
});
