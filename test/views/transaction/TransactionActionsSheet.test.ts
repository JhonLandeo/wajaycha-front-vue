import { describe, it, expect } from 'vitest';
import { defineComponent, h } from 'vue';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import TransactionActionsSheet from '@/views/transaction/components/TransactionActionsSheet.vue';
import type { ITransaction } from '@/interfaces/ITransaction';

const transaction = {
  id: 11,
  detail_name: 'Plaza Vea',
  amount: 120.5,
  date_operation: '2026-08-01',
  type_transaction: 'expense',
  is_manual: true,
  category_id: 1,
  category: { id: 1, name: 'Mercado' },
  source_type: 'bank',
  frequency: 1
} as unknown as ITransaction;

const categories = [
  { id: 1, name: 'Mercado' },
  { id: 2, name: 'Transporte' }
];

/**
 * `v-select` se registra global en `main.ts`, así que en la suite no existe.
 * Un stub booleano no reemite nada y dejaría el camino de elegir categoría sin
 * probar; este es un `<select>` nativo que habla el mismo contrato: recibe
 * `options` y emite `update:modelValue` con el id, o `null` al vaciarse.
 */
const VSelectStub = defineComponent({
  props: { options: { type: Array, default: () => [] }, inputId: { type: String, default: '' } },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h(
        'select',
        {
          id: props.inputId,
          onChange: (event: Event) => {
            const raw = (event.target as HTMLSelectElement).value;
            emit('update:modelValue', raw === '' ? null : Number(raw));
          }
        },
        [
          h('option', { value: '' }, ''),
          ...(props.options as { value: number; label: string }[]).map((option) =>
            h('option', { value: String(option.value) }, option.label)
          )
        ]
      );
  }
});

const open = (overrides: Partial<ITransaction> = {}) =>
  render(TransactionActionsSheet, {
    props: { transaction: { ...transaction, ...overrides }, categories },
    global: { stubs: { 'v-icon': true }, components: { 'v-select': VSelectStub } }
  });

describe('TransactionActionsSheet', () => {
  it('titula con el movimiento y resume monto y fecha', () => {
    open();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Plaza Vea' })).toBeInTheDocument();
    expect(screen.getByText(/-S\/\s?120\.50 · 1 ago/)).toBeInTheDocument();
  });

  it('resume la parte asignada y el ticket completo cuando el movimiento se repartió', () => {
    open({ amount: 100, allocated_amount: 60 });

    expect(screen.getByText(/-S\/\s?60\.00 · parte de S\/\s?100\.00 · 1 ago/)).toBeInTheDocument();
  });

  it('ofrece dividir un gasto', async () => {
    const { emitted } = open();

    await userEvent.click(screen.getByRole('button', { name: 'Dividir movimiento' }));

    expect(emitted().split).toHaveLength(1);
  });

  it('nombra editar reparto cuando el movimiento ya está dividido', () => {
    open({ has_splits: true });

    expect(screen.getByRole('button', { name: 'Editar reparto' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dividir movimiento' })).toBeNull();
  });

  it('no muestra el selector de categoría única cuando el movimiento está repartido', () => {
    open({ has_splits: true });

    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.getByText(/repartido entre varias categorías/i)).toBeInTheDocument();
  });

  it('no ofrece dividir un ingreso', () => {
    open({ type_transaction: 'income' });

    expect(screen.queryByRole('button', { name: 'Dividir movimiento' })).toBeNull();
  });

  it('ofrece editar y eliminar cuando el movimiento es manual', () => {
    open({ is_manual: true });

    expect(screen.getByRole('button', { name: 'Editar movimiento' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar movimiento' })).toBeInTheDocument();
  });

  it('explica por qué un movimiento del banco no se edita, en vez de mostrar botones muertos', () => {
    open({ is_manual: false });

    expect(screen.queryByRole('button', { name: 'Editar movimiento' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Eliminar movimiento' })).toBeNull();
    expect(screen.getByText(/vino de tu banco/i)).toBeInTheDocument();
  });

  it('emite edit', async () => {
    const { emitted } = open();

    await userEvent.click(screen.getByRole('button', { name: 'Editar movimiento' }));

    expect(emitted().edit).toHaveLength(1);
  });

  it('emite delete', async () => {
    const { emitted } = open();

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar movimiento' }));

    expect(emitted().delete).toHaveLength(1);
  });

  it('el selector de categoría tiene etiqueta', () => {
    open();

    expect(screen.getByText('Categoría')).toBeInTheDocument();
  });

  it('emite update-category con la categoría elegida', async () => {
    const { emitted } = open();

    await userEvent.selectOptions(screen.getByRole('combobox'), '2');

    expect(emitted()['update-category']).toEqual([[2]]);
  });

  it('ignora el vaciado del selector', async () => {
    // `v-select` emite `null` al limpiar. Descategorizar no es un flujo que
    // exista —`updateCategory` pide un `category_id`— y mandarlo sería un 422.
    const { emitted } = open();

    await userEvent.selectOptions(screen.getByRole('combobox'), '');

    expect(emitted()['update-category']).toBeUndefined();
  });

  it('cierra al tocar el botón de cerrar', async () => {
    const { emitted } = open();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(emitted().close).toHaveLength(1);
  });
});
