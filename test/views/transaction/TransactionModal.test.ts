import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { defineComponent, h } from 'vue';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { flushPromises } from '@vue/test-utils';
import TransactionModal from '@/views/transaction/components/TransactionModal.vue';
import CategoryRepository from '@/repositories/CategoryRepository';
import DetailRepository from '@/repositories/DetailRepository';
import type { ITransaction } from '@/interfaces/ITransaction';

vi.mock('@/repositories/TransactionRepository', () => ({
  default: {
    update: vi.fn(),
    store: vi.fn(),
  },
}));

vi.mock('@/repositories/CategoryRepository', () => ({
  default: { all: vi.fn() },
}));

vi.mock('@/repositories/DetailRepository', () => ({
  default: { index: vi.fn() },
}));

vi.mock('vue-toastification', () => ({
  useToast: vi.fn(() => ({ success: vi.fn(), error: vi.fn() })),
}));

const VSelectStub = defineComponent({
  props: {
    options: { type: Array, default: () => [] },
    inputId: { type: String, default: '' },
    modelValue: { default: null },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h(
        'select',
        {
          id: props.inputId,
          value: props.modelValue ?? '',
          disabled: props.disabled,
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

const splitTransaction = {
  id: 9,
  detail_name: 'Supermercado',
  amount: 100,
  date_operation: '2026-08-10',
  type_transaction: 'expense',
  is_manual: true,
  category_id: null,
  category: { id: null },
  detail_id: 4,
  source_type: 'manual',
  frequency: 1,
  splits: [
    { category_id: 1, amount: '60.00' },
    { category_id: 2, amount: '40.00' },
  ],
} as unknown as ITransaction;

describe('TransactionModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (CategoryRepository.all as unknown as Mock).mockResolvedValue({ data: [] });
    (DetailRepository.index as unknown as Mock).mockResolvedValue({ data: { data: [] } });
  });

  it('muestra el aviso, deshabilita monto/categoría y remite al editor de reparto', async () => {
    const { emitted } = render(TransactionModal, {
      props: { transaction: splitTransaction },
      global: { stubs: { 'v-select': VSelectStub } },
    });

    await flushPromises();

    expect(screen.getByText('Este movimiento está repartido')).toBeInTheDocument();
    expect(screen.getByText('Se edita desde el reparto.')).toBeInTheDocument();

    expect(screen.getByRole('spinbutton')).toBeDisabled();
    expect(screen.getByLabelText('Categoría')).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Editar reparto' }));

    expect(emitted().split).toHaveLength(1);
  });
});
