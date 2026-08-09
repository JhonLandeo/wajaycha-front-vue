import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { withSetup } from '../helpers/withSetup';
import TransactionRepository from '@/repositories/TransactionRepository';
import CategoryRepository from '@/repositories/CategoryRepository';
import TagRepository from '@/repositories/TagRepository';
import Swal from 'sweetalert2';
import { useTransactions } from '@/composables/useTransactions';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));

vi.mock('@/repositories/TransactionRepository', () => ({
  default: { index: vi.fn(), show: vi.fn(), update: vi.fn(), destroy: vi.fn() }
}));

vi.mock('@/repositories/CategoryRepository', () => ({
  default: { all: vi.fn() }
}));

vi.mock('@/repositories/TagRepository', () => ({
  default: { index: vi.fn() }
}));

vi.mock('sweetalert2', () => ({
  default: { fire: vi.fn() }
}));

const indexMock = TransactionRepository.index as Mock;
const showMock = TransactionRepository.show as Mock;
const updateMock = TransactionRepository.update as Mock;
const destroyMock = TransactionRepository.destroy as Mock;
const allCategoriesMock = CategoryRepository.all as Mock;
const tagsMock = TagRepository.index as Mock;
const fireMock = Swal.fire as unknown as Mock;

const selection = {
  category_id: 5,
  name: 'Plaza Vea',
  transaction_id: 77,
  source_type: 'yape',
  amount: 42.5,
  type_transaction: 'expense',
  date_operation: '2026-08-01'
};

describe('useTransactions', () => {
  let onRefreshTable: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    onRefreshTable = vi.fn();
    indexMock.mockResolvedValue({ data: { data: [] } });
    allCategoriesMock.mockResolvedValue({ data: [] });
    tagsMock.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads categories and tags on mount', async () => {
    const categories = [{ id: 1, name: 'Comida' }];
    const tags = [{ id: 3, name: 'Recurrente' }];
    allCategoriesMock.mockResolvedValue({ data: categories });
    tagsMock.mockResolvedValue({ data: tags });

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();

    expect(transactions.optionsCategory.value).toEqual(categories);
    expect(transactions.tags.value).toEqual(tags);
  });

  it('still mounts when the catalogue endpoints are down', async () => {
    allCategoriesMock.mockRejectedValue(new Error('503'));
    tagsMock.mockRejectedValue(new Error('503'));

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();

    expect(transactions.optionsCategory.value).toEqual([]);
    expect(transactions.tags.value).toEqual([]);
  });

  it('leaves tags empty when the tag endpoint answers without a body', async () => {
    tagsMock.mockResolvedValue({ data: null });

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();

    expect(transactions.tags.value).toEqual([]);
  });

  it('gives uncategorised rows a null category so the table can bind to it', async () => {
    indexMock.mockResolvedValue({
      data: { data: [{ id: 1, category: null }, { id: 2, category: { id: 9 } }] }
    });

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    const { data } = await transactions.getTransaction();

    expect(data[0].category).toEqual({ id: null });
    expect(data[1].category).toEqual({ id: 9 });
  });

  it('converts the zero-based month filter into the one-based month the API expects', async () => {
    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    transactions.filterDashboard.filterDate.month = 0;

    await transactions.getTransaction();

    expect(indexMock).toHaveBeenCalledWith(expect.objectContaining({ month: 1 }));
  });

  it('reloads the table as soon as it is set up', async () => {
    withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();

    expect(onRefreshTable).toHaveBeenCalled();
  });

  it('does nothing when confirming a category change with no row selected', async () => {
    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();
    onRefreshTable.mockClear();

    await transactions.onConfirmUpdateCategory({ reason: 'x', tag_id: null, is_frequent: false });

    expect(updateMock).not.toHaveBeenCalled();
    expect(onRefreshTable).not.toHaveBeenCalled();
  });

  it('sends the selected row together with the period and the confirmation payload', async () => {
    updateMock.mockResolvedValue({});

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();
    transactions.filterDashboard.filterDate.month = 6;
    transactions.filterDashboard.filterDate.year = 2026;
    // The filter watcher reloads on its own; let it settle so the assertion below
    // counts only the reload caused by confirming the category change.
    await flushPromises();
    onRefreshTable.mockClear();

    transactions.updateCategory(
      selection.category_id,
      selection.name,
      selection.transaction_id,
      selection.source_type,
      selection.amount,
      selection.type_transaction,
      selection.date_operation
    );
    await transactions.onConfirmUpdateCategory({ reason: 'mal clasificada', tag_id: 4, is_frequent: true });

    expect(updateMock).toHaveBeenCalledWith(selection.transaction_id, {
      ...selection,
      month: 7,
      year: 2026,
      reason: 'mal clasificada',
      tag_id: 4,
      is_frequent: true
    });
    expect(transactions.modalUpdateCategoryOpen.value).toBe(false);
    expect(onRefreshTable).toHaveBeenCalledTimes(1);
  });

  it('does not reload the table when the category update fails', async () => {
    updateMock.mockRejectedValue(new Error('422'));

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();
    onRefreshTable.mockClear();

    transactions.updateCategory(
      selection.category_id,
      selection.name,
      selection.transaction_id,
      selection.source_type,
      selection.amount,
      selection.type_transaction,
      selection.date_operation
    );
    await transactions.onConfirmUpdateCategory({ reason: 'x', tag_id: null, is_frequent: false });

    expect(toast.error).toHaveBeenCalledWith('Error al actualizar la categoría');
    expect(onRefreshTable).not.toHaveBeenCalled();
  });

  it('opens the create modal with no row loaded for editing', async () => {
    showMock.mockResolvedValue({ data: { id: 1 } });

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await transactions.openEditModal(1);
    transactions.openCreateModal();

    expect(transactions.transactionToEdit.value).toBeNull();
    expect(transactions.modalTransaction.value).toBe(true);
  });

  it('keeps the edit modal closed when the row cannot be fetched', async () => {
    showMock.mockRejectedValue(new Error('404'));

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await transactions.openEditModal(99);

    expect(transactions.modalTransaction.value).toBe(false);
    expect(transactions.transactionToEdit.value).toBeNull();
    expect(toast.error).toHaveBeenCalledWith('Error al obtener la transacción');
  });

  it('does not destroy anything when the confirmation is dismissed', async () => {
    fireMock.mockResolvedValue({ isConfirmed: false });

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();
    onRefreshTable.mockClear();

    await transactions.deleteTransaction(5);

    expect(destroyMock).not.toHaveBeenCalled();
    expect(onRefreshTable).not.toHaveBeenCalled();
  });

  it('destroys, notifies and reloads once the deletion is confirmed', async () => {
    fireMock.mockResolvedValue({ isConfirmed: true });
    destroyMock.mockResolvedValue({});

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();
    onRefreshTable.mockClear();

    await transactions.deleteTransaction(5);

    expect(destroyMock).toHaveBeenCalledWith(5);
    expect(toast.success).toHaveBeenCalledWith('Transacción eliminada exitosamente');
    expect(onRefreshTable).toHaveBeenCalledTimes(1);
  });

  it('does not reload the table when the deletion fails', async () => {
    fireMock.mockResolvedValue({ isConfirmed: true });
    destroyMock.mockRejectedValue(new Error('500'));

    const [transactions] = withSetup(() => useTransactions(onRefreshTable));
    await flushPromises();
    onRefreshTable.mockClear();

    await transactions.deleteTransaction(5);

    expect(toast.error).toHaveBeenCalledWith('Error al eliminar la transacción');
    expect(onRefreshTable).not.toHaveBeenCalled();
  });
});
