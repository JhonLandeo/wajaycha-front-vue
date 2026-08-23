import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import UpdateCategoryModal from '@/views/transaction/components/UpdateCategoryModal.vue';

const transactionData = {
  category_id: 3,
  name: 'YAPE A JUANA',
  transaction_id: 42,
  source_type: 'yape',
  amount: 25.5,
  type_transaction: 'expense',
  date_operation: '2026-08-14'
};

const tags = [
  { id: 1, name: 'Emergencia' },
  { id: 2, name: 'Antojo' }
];

const open = (props: Record<string, unknown> = {}) =>
  render(UpdateCategoryModal, { props: { show: true, transactionData, tags, ...props } });

const done = () => screen.getByRole('button', { name: 'Listo' });
const chip = (name: string) => screen.getByRole('button', { name });
const recurringSwitch = () => screen.getByRole('checkbox', { name: '¿Se repite todos los meses?' });

describe('UpdateCategoryModal', () => {
  it('muestra el movimiento sobre el que se está preguntando', () => {
    open();

    expect(screen.getByText('YAPE A JUANA')).toBeInTheDocument();
    expect(screen.getByText(/2026-08-14/)).toBeInTheDocument();
  });

  it('ya no dice que la acción es irreversible', () => {
    // Cambiar una categoría se deshace volviéndola a cambiar. El copy anterior
    // —«¿Estás seguro?», «¡No podrás revertir esto!»— asustaba con una
    // consecuencia que no existe, y encima mientras pedía reflexionar.
    open();

    expect(screen.queryByText(/no podrás revertir/i)).toBeNull();
    expect(screen.queryByText(/estás seguro/i)).toBeNull();
  });

  it('guarda sin motivo ni recurrencia si el usuario no toca nada', async () => {
    const { emitted } = open();

    await userEvent.click(done());

    expect(emitted().confirm[0]).toEqual([
      { reason: 'no_reason', tag_id: null, is_frequent: false }
    ]);
  });

  it('registra que el movimiento se repite', async () => {
    const { emitted } = open();

    await userEvent.click(recurringSwitch());
    await userEvent.click(done());

    expect(emitted().confirm[0]).toEqual([
      { reason: 'no_reason', tag_id: null, is_frequent: true }
    ]);
  });

  it('registra el motivo elegido', async () => {
    const { emitted } = open();

    await userEvent.click(chip('Antojo'));
    await userEvent.click(done());

    expect(emitted().confirm[0]).toEqual([
      { reason: 'with_reason', tag_id: 2, is_frequent: false }
    ]);
  });

  it('deja retractarse volviendo a tocar el motivo', async () => {
    // Sin esto, un toque accidental no tiene vuelta atrás: las fichas no
    // tienen un «ninguno» explícito.
    const { emitted } = open();

    await userEvent.click(chip('Antojo'));
    await userEvent.click(chip('Antojo'));
    await userEvent.click(done());

    expect(emitted().confirm[0]).toEqual([
      { reason: 'no_reason', tag_id: null, is_frequent: false }
    ]);
  });

  it('marca visualmente el motivo elegido para un lector de pantalla', async () => {
    open();

    await userEvent.click(chip('Emergencia'));

    expect(chip('Emergencia')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Antojo')).toHaveAttribute('aria-pressed', 'false');
  });

  it('guarda igual cuando el usuario cierra la hoja sin contestar', async () => {
    // La decisión del paso: elegir la categoría fue deliberado, las dos
    // preguntas las agregamos nosotros. Antes, cerrar dejaba la fila mostrando
    // la categoría nueva mientras la API seguía con la vieja.
    const { emitted } = open();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(emitted().confirm).toHaveLength(1);
    expect(emitted().confirm[0]).toEqual([
      { reason: 'no_reason', tag_id: null, is_frequent: false }
    ]);
    expect(emitted().close).toHaveLength(1);
  });

  it('conserva lo contestado cuando el cierre viene de la hoja', async () => {
    const { emitted } = open();

    await userEvent.click(chip('Emergencia'));
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(emitted().confirm[0]).toEqual([
      { reason: 'with_reason', tag_id: 1, is_frequent: false }
    ]);
  });

  it('no pregunta por el motivo cuando el usuario no tiene etiquetas', () => {
    open({ tags: [] });

    expect(screen.queryByText('¿Hubo algún motivo?')).toBeNull();
  });

  it('arranca en blanco cada vez que se vuelve a abrir', async () => {
    const { rerender, emitted } = open();

    await userEvent.click(chip('Antojo'));
    await rerender({ show: false, transactionData, tags });
    await rerender({ show: true, transactionData, tags });
    await userEvent.click(done());

    expect(emitted().confirm[0]).toEqual([
      { reason: 'no_reason', tag_id: null, is_frequent: false }
    ]);
  });
});
