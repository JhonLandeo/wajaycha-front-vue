import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import TransactionListRow from '@/views/transaction/components/TransactionListRow.vue';
import type { ITransaction } from '@/interfaces/ITransaction';

const expense = {
  id: 11,
  detail_name: 'Plaza Vea',
  amount: 120.5,
  date_operation: '2026-08-01',
  type_transaction: 'expense',
  is_manual: false,
  category_id: 1,
  category: { id: 1, name: 'Mercado' },
  source_type: 'bank',
  frequency: 1
} as unknown as ITransaction;

const row = (overrides: Partial<ITransaction> = {}) =>
  render(TransactionListRow, {
    props: { transaction: { ...expense, ...overrides } },
    global: { stubs: { 'v-icon': true } }
  });

describe('TransactionListRow', () => {
  it('muestra nombre, fecha corta y categoría', () => {
    row();

    expect(screen.getByText('Plaza Vea')).toBeInTheDocument();
    expect(screen.getByText(/1 ago/)).toBeInTheDocument();
    expect(screen.getByText('Mercado')).toBeInTheDocument();
  });

  it('marca un gasto en rojo y con signo negativo', () => {
    row();

    const amount = screen.getByText('-S/ 120.50');
    expect(amount).toBeInTheDocument();
    expect(amount.className).toContain('text-danger');
  });

  it('marca un ingreso en verde y con signo positivo', () => {
    row({ type_transaction: 'income', amount: 5000 });

    const amount = screen.getByText('+S/ 5,000.00');
    expect(amount.className).toContain('text-success');
  });

  it('el signo sale del tipo y no del signo del monto', () => {
    // En la base `amount` es SIEMPRE positivo: 6287 gastos con mínimo 0.00.
    // Un `amount > 0 ? verde : rojo` pintaba de verde hasta los gastos.
    row({ type_transaction: 'expense', amount: 120.5 });

    expect(screen.getByText('-S/ 120.50').className).toContain('text-danger');
  });

  it('no adelanta la fecha un día por zona horaria', () => {
    // `new Date('2026-08-01')` es medianoche UTC, o sea el 31 de julio en Lima.
    row({ date_operation: '2026-08-01' });

    expect(screen.getByText(/1 ago/)).toBeInTheDocument();
    expect(screen.queryByText(/jul/)).toBeNull();
  });

  it('avisa cuando el movimiento no tiene categoría', () => {
    row({ category_id: null, category: { id: null } });

    const label = screen.getByText('Sin categoría');
    expect(label).toBeInTheDocument();
    expect(label.className).toContain('text-warning');
  });

  it('nombra repartido cuando el movimiento tiene splits', () => {
    row({ category_id: null, category: { id: null }, has_splits: true });

    const label = screen.getByText('Repartido');
    expect(label).toBeInTheDocument();
    expect(label.className).toContain('text-action-strong');
    expect(screen.queryByText('Sin categoría')).toBeNull();
  });

  it('la fila entera es un solo botón con nombre accesible completo', () => {
    row();

    // `\s` y no un espacio literal: `Intl.NumberFormat('es-PE')` separa el
    // símbolo del número con un espacio duro (U+00A0), y el cálculo del nombre
    // accesible no lo normaliza.
    const button = screen.getByRole('button', {
      name: /^Plaza Vea, -S\/\s120\.50, Mercado, 1 ago$/
    });
    expect(button).toBeInTheDocument();
  });

  it('identifica los movimientos frecuentes y su categoría de regla', () => {
    row({ has_rule: true, rule_category_name: 'Transporte' });

    const button = screen.getByRole('button', { name: /frecuente, Transporte/ });
    expect(button).toBeInTheDocument();
    expect(screen.getByText('Transporte')).toBeInTheDocument();
  });

  it('no marca de frecuente un comercio sin regla aprendida', () => {
    row({ has_rule: false });

    expect(screen.queryByRole('button', { name: /frecuente/ })).toBeNull();
    expect(screen.queryByText('Frecuente')).toBeNull();
  });

  it('muestra la parte asignada cuando el listado viene filtrado por categoría', () => {
    row({ amount: 100, allocated_amount: 60 });

    expect(screen.getByText('-S/ 60.00')).toBeInTheDocument();
    expect(screen.getByText(/parte de S\/\s?100\.00/)).toBeInTheDocument();
  });

  it('emite select al tocarla', async () => {
    const { emitted } = row();

    await userEvent.click(screen.getByRole('button'));

    expect(emitted().select).toHaveLength(1);
  });
});
