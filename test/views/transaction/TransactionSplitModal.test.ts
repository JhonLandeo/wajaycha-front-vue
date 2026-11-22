import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { defineComponent, h } from 'vue';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { flushPromises } from '@vue/test-utils';
import TransactionSplitModal from '@/views/transaction/components/TransactionSplitModal.vue';
import TransactionRepository from '@/repositories/TransactionRepository';
import type { ICategory } from '@/interfaces/ICategory';
import type { ITransaction, ITransactionSplit } from '@/interfaces/ITransaction';

vi.mock('@/repositories/TransactionRepository', () => ({
  default: {
    show: vi.fn(),
    setSplits: vi.fn(),
    clearSplits: vi.fn(),
  },
}));

vi.mock('vue-toastification', () => ({
  useToast: vi.fn(() => ({ success: vi.fn(), error: vi.fn() })),
}));

const showMock = TransactionRepository.show as unknown as Mock;
const setSplitsMock = TransactionRepository.setSplits as unknown as Mock;
const clearSplitsMock = TransactionRepository.clearSplits as unknown as Mock;

const categories = [
  { id: 1, name: 'Comida', type: 'expense' },
  { id: 2, name: 'Limpieza', type: 'expense' },
] as ICategory[];

const baseTransaction: ITransaction = {
  id: 9,
  detail_name: 'Supermercado',
  amount: 100,
  date_operation: '2026-08-10',
  type_transaction: 'expense',
  is_manual: false,
  category_id: null,
  category: { id: null } as ITransaction['category'],
  source_type: 'import_statement',
  frequency: 1,
  splits: [],
} as ITransaction;

/**
 * `v-select` se registra global en `main.ts` y no existe en la suite. El stub
 * habla el mismo contrato que `BaseSelect`: recibe opciones y emite el id.
 */
const VSelectStub = defineComponent({
  props: {
    options: { type: Array, default: () => [] },
    inputId: { type: String, default: '' },
    modelValue: { default: null },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h(
        'select',
        {
          id: props.inputId,
          value: props.modelValue ?? '',
          onChange: (event: Event) => {
            const raw = (event.target as HTMLSelectElement).value;
            emit('update:modelValue', raw === '' ? null : Number(raw));
          },
        },
        [
          h('option', { value: '' }, ''),
          ...(props.options as { value: number; label: string }[]).map((option) =>
            h('option', { value: String(option.value) }, option.label)
          ),
        ]
      );
  },
});

const renderModal = () =>
  render(TransactionSplitModal, {
    props: { transactionId: 9, categories },
    global: { stubs: { 'v-select': VSelectStub } },
  });

const fillRow = async (index: number, categoryId: number, amount: string) => {
  const combos = screen.getAllByRole('combobox');
  await userEvent.selectOptions(combos[index], String(categoryId));

  const amounts = screen.getAllByRole('spinbutton');
  await userEvent.type(amounts[index], amount);
};

describe('TransactionSplitModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    showMock.mockResolvedValue({ data: { ...baseTransaction } });
    setSplitsMock.mockResolvedValue({ data: { ...baseTransaction } });
    clearSplitsMock.mockResolvedValue({ data: { ...baseTransaction } });
  });

  it('carga el movimiento y muestra el total con el guardado deshabilitado', async () => {
    renderModal();
    await flushPromises();

    expect(showMock).toHaveBeenCalledWith(9);
    expect(screen.getByText('Total del movimiento')).toBeInTheDocument();
    expect(screen.getByText('Falta asignar S/ 100.00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar reparto' })).toBeDisabled();
  });

  it('guarda dos líneas cuando el reparto cuadra con el total', async () => {
    const { emitted } = renderModal();
    await flushPromises();

    await fillRow(0, 1, '60');
    await fillRow(1, 2, '40');

    expect(screen.getByText('El reparto cuadra con el total')).toBeInTheDocument();
    expect(screen.getByText('60% del movimiento')).toBeInTheDocument();
    expect(screen.getByText('40% del movimiento')).toBeInTheDocument();

    const save = screen.getByRole('button', { name: 'Guardar reparto' });
    expect(save).not.toBeDisabled();

    await userEvent.click(save);

    expect(setSplitsMock).toHaveBeenCalledWith(9, [
      { category_id: 1, amount: '60.00' },
      { category_id: 2, amount: '40.00' },
    ]);
    expect(emitted().saved).toHaveLength(1);
    expect(emitted().close).toHaveLength(1);
  });

  it('completa una fila con el resto calculado', async () => {
    renderModal();
    await flushPromises();

    await fillRow(0, 1, '60');

    const remainderButtons = screen.getAllByRole('button', { name: /Usar resto/ });
    await userEvent.click(remainderButtons[1]);

    const amounts = screen.getAllByRole('spinbutton');
    expect((amounts[1] as HTMLInputElement).value).toBe('40.00');
    expect(screen.getByText('El reparto cuadra con el total')).toBeInTheDocument();
  });

  it('carga un reparto existente y ofrece quitarlo', async () => {
    const splits: ITransactionSplit[] = [
      { category_id: 1, amount: '60.00' },
      { category_id: 2, amount: '40.00' },
    ];
    showMock.mockResolvedValue({ data: { ...baseTransaction, splits } });

    renderModal();
    await flushPromises();

    expect(screen.getByRole('heading', { name: 'Editar reparto' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quitar reparto' })).toBeInTheDocument();

    const amounts = screen.getAllByRole('spinbutton');
    expect((amounts[0] as HTMLInputElement).value).toBe('60.00');
    expect((amounts[1] as HTMLInputElement).value).toBe('40.00');
    expect(screen.getByText('El reparto cuadra con el total')).toBeInTheDocument();
  });

  it('quita el reparto después de confirmar', async () => {
    showMock.mockResolvedValue({
      data: {
        ...baseTransaction,
        splits: [
          { category_id: 1, amount: '60.00' },
          { category_id: 2, amount: '40.00' },
        ],
      },
    });

    const { emitted } = renderModal();
    await flushPromises();

    await userEvent.click(screen.getByRole('button', { name: 'Quitar reparto' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí, quitar' }));

    expect(clearSplitsMock).toHaveBeenCalledWith(9, null);
    expect(emitted().saved).toHaveLength(1);
  });

  it('quita el reparto dejando la categoría elegida', async () => {
    showMock.mockResolvedValue({
      data: {
        ...baseTransaction,
        splits: [
          { category_id: 1, amount: '60.00' },
          { category_id: 2, amount: '40.00' },
        ],
      },
    });

    renderModal();
    await flushPromises();

    await userEvent.click(screen.getByRole('button', { name: 'Quitar reparto' }));
    await userEvent.selectOptions(screen.getByLabelText('Dejar en la categoría'), '1');
    await userEvent.click(screen.getByRole('button', { name: 'Sí, quitar' }));

    expect(clearSplitsMock).toHaveBeenCalledWith(9, 1);
  });

  it('no deja guardar si la suma no cuadra', async () => {
    renderModal();
    await flushPromises();

    await fillRow(0, 1, '60');
    await fillRow(1, 2, '30');

    expect(screen.getByText('Falta asignar S/ 10.00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar reparto' })).toBeDisabled();
  });
});
