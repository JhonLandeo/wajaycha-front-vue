import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import ImportListRow from '@/views/import/components/ImportListRow.vue';
import type { IImport } from '@/interfaces/IImport';

const item: IImport = {
  id: 7,
  name: 'estado-cuenta.pdf',
  financial_entity: 'BCP',
  payment_service: null,
  url: '/storage/files/estado-cuenta.pdf',
  created_at: '2026-08-12 10:30:00',
  status: 'completed',
  status_label: 'Completado',
  extension: 'pdf'
};

const row = (overrides: Partial<IImport> = {}) =>
  render(ImportListRow, {
    props: { item: { ...item, ...overrides } },
    global: { stubs: { 'v-icon': true } }
  });

describe('ImportListRow', () => {
  it('muestra el archivo, su origen y su fecha', () => {
    row();

    expect(screen.getByText('estado-cuenta.pdf')).toBeInTheDocument();
    expect(screen.getByText('BCP · 12 ago')).toBeInTheDocument();
  });

  it('lee la fecha de un timestamp completo sin adelantarla un día', () => {
    // La API manda `Y-m-d H:i:s`, no una fecha pelada.
    row({ created_at: '2026-01-01 23:59:00' });

    expect(screen.getByText(/1 ene/)).toBeInTheDocument();
  });

  it('usa el servicio de pago cuando no hay entidad financiera', () => {
    row({ financial_entity: null, payment_service: 'Yape' });

    expect(screen.getByText('Yape · 12 ago')).toBeInTheDocument();
  });

  it('se queda con la fecha sola si no hay ni entidad ni servicio', () => {
    row({ financial_entity: null, payment_service: null });

    expect(screen.getByText('12 ago')).toBeInTheDocument();
  });

  it('muestra el estado como insignia', () => {
    row({ status: 'failed', status_label: 'Fallido' });

    expect(screen.getByText('Fallido')).toBeInTheDocument();
  });

  it('la fila entera descarga, porque es la única acción que hay', async () => {
    const { emitted } = row();

    await userEvent.click(screen.getByRole('button', { name: 'Descargar estado-cuenta.pdf' }));

    expect(emitted().download).toHaveLength(1);
  });
});
