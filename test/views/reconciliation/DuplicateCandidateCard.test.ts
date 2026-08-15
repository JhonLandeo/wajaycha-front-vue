import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import DuplicateCandidateCard from '@/views/reconciliation/components/DuplicateCandidateCard.vue';
import type { IReconciliationCandidate } from '@/interfaces/IReconciliation';

const candidate: IReconciliationCandidate = {
  id: 1,
  detected_at: '2026-08-12T14:00:00.000Z',
  transaction: {
    id: 10,
    amount: '25.50',
    type_transaction: 'expense',
    date_operation: '2026-08-10T19:31:00.000Z',
    source_type: 'import_app',
    description: 'JUAN PEREZ RODRIGUEZ',
    message: 'Almuerzo'
  },
  candidate: {
    id: 11,
    amount: '25.50',
    type_transaction: 'expense',
    date_operation: '2026-08-10T19:30:00.000Z',
    source_type: 'capture',
    description: 'bodega de la esquina',
    message: null
  }
};

const renderCard = (
  overrides: Partial<IReconciliationCandidate> = {},
  resolving = false,
  mode: 'ask' | 'merged' = 'ask'
) =>
  render(DuplicateCandidateCard, {
    props: { candidate: { ...candidate, ...overrides }, resolving, mode },
    global: { stubs: { 'v-icon': true } }
  });

describe('DuplicateCandidateCard', () => {
  it('muestra las dos descripciones y de qué puerta vino cada una', () => {
    renderCard();

    // Son justamente las que no coinciden: sin verlas juntas no hay decisión posible.
    expect(screen.getByText('bodega de la esquina')).toBeInTheDocument();
    expect(screen.getByText('JUAN PEREZ RODRIGUEZ')).toBeInTheDocument();
    expect(screen.getByText('Foto por Telegram')).toBeInTheDocument();
    expect(screen.getByText('Excel de Yape')).toBeInTheDocument();
  });

  it('muestra el monto una sola vez, en soles', () => {
    renderCard();

    expect(screen.getAllByText(/25[.,]50/)).toHaveLength(1);
    expect(screen.getByText('Gasto')).toBeInTheDocument();
  });

  it('dice que no se borra nada', () => {
    renderCard();

    expect(screen.getByText(/No se borra nada/)).toBeInTheDocument();
  });

  it('emite la decisión que el usuario tomó', async () => {
    const { emitted } = renderCard();

    await userEvent.click(screen.getByRole('button', { name: /mismo movimiento/i }));
    await userEvent.click(screen.getByRole('button', { name: /son distintos/i }));

    expect(emitted().confirm).toHaveLength(1);
    expect(emitted().reject).toHaveLength(1);
  });

  it('no acepta clics mientras la respuesta viaja', async () => {
    const { emitted } = renderCard({}, true);

    await userEvent.click(screen.getByRole('button', { name: /mismo movimiento/i }));

    expect(emitted().confirm).toBeUndefined();
  });

  it('nombra el estado de cuenta cuando el par vino del PDF del banco', () => {
    // El importador de PDF pasó a cruzarse con el resto, así que este par dejó de
    // ser hipotético y es el más frecuente. Y las horas de diferencia son parte
    // del caso: el banco asienta cuando asienta, no cuando pagaste.
    renderCard({
      candidate: {
        ...candidate.candidate,
        source_type: 'import_statement',
        description: 'PANA BODE a 060684',
        date_operation: '2026-08-10T05:00:00.000Z'
      }
    });

    expect(screen.getByText('Estado de cuenta')).toBeInTheDocument();
    expect(screen.getByText('Excel de Yape')).toBeInTheDocument();
    expect(screen.getByText('PANA BODE a 060684')).toBeInTheDocument();
  });

  it('no se queda en blanco ante un origen que el backend agregue después', () => {
    renderCard({
      candidate: { ...candidate.candidate, source_type: 'algo_nuevo', description: null }
    });

    expect(screen.getByText('Otro origen')).toBeInTheDocument();
    expect(screen.getByText('Sin descripción')).toBeInTheDocument();
  });

  it('en modo unificado ofrece separar y nada más', () => {
    renderCard({}, false, 'merged');

    // Ya está unificado: preguntar "¿es el mismo?" sobre algo que el sistema ya
    // unió sería ofrecer una decisión que ya está tomada.
    expect(screen.getByRole('button', { name: /sepáralos/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /mismo movimiento/i })).toBeNull();
    expect(screen.getByText(/Ningún movimiento se borró/)).toBeInTheDocument();
  });

  it('emite la separación de un par ya unificado', async () => {
    const { emitted } = renderCard({}, false, 'merged');

    await userEvent.click(screen.getByRole('button', { name: /sepáralos/i }));

    expect(emitted().undo).toHaveLength(1);
  });

  it('nombra un ingreso como ingreso', () => {
    renderCard({
      transaction: { ...candidate.transaction, type_transaction: 'income' }
    });

    expect(screen.getByText('Ingreso')).toBeInTheDocument();
  });
});
