import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { nextTick } from 'vue';
import { withSetup } from '../helpers/withSetup';
import CategoryRepository from '@/repositories/CategoryRepository';
import Swal from 'sweetalert2';
import { useCategories, ActionType } from '@/composables/useCategories';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));

vi.mock('@/repositories/CategoryRepository', () => ({
  default: { index: vi.fn(), delete: vi.fn() }
}));

vi.mock('sweetalert2', () => ({
  default: { fire: vi.fn() }
}));

const indexMock = CategoryRepository.index as Mock;
const deleteMock = CategoryRepository.delete as Mock;
const fireMock = Swal.fire as unknown as Mock;

const confirmDialog = () => fireMock.mockResolvedValue({ isConfirmed: true });
const dismissDialog = () => fireMock.mockResolvedValue({ isConfirmed: false });

describe('useCategories', () => {
  let onRefreshTable: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    onRefreshTable = vi.fn();
    indexMock.mockResolvedValue({ data: { data: [], total: 0 } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts with every dialog closed and nothing selected', () => {
    const [categories] = withSetup(() => useCategories(onRefreshTable));

    expect(categories.modal.value).toBe(false);
    expect(categories.ruleModal.value).toBe(false);
    expect(categories.currentCategoryId.value).toBe(0);
    expect(categories.currentAction.value).toBe(ActionType.CREATE);
  });

  it('defaults the period filter to the current month, one-based', () => {
    const [categories] = withSetup(() => useCategories(onRefreshTable));

    expect(categories.filterCategory.value).toEqual({
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
      search: ''
    });
  });

  it('asks for the first page of ten when called with no arguments', async () => {
    const [categories] = withSetup(() => useCategories(onRefreshTable));

    await categories.getCategory();

    expect(indexMock).toHaveBeenCalledWith(expect.objectContaining({ per_page: 10, page: 1 }));
  });

  it('sends pagination and the active filters to the repository', async () => {
    const [categories] = withSetup(() => useCategories(onRefreshTable));
    categories.filterCategory.value.year = 2025;
    categories.filterCategory.value.month = 4;
    categories.filterCategory.value.search = 'super';

    await categories.getCategory({ per_page: 50, page: 3 });

    expect(indexMock).toHaveBeenCalledWith({
      per_page: 50,
      page: 3,
      year: 2025,
      month: 4,
      search: 'super'
    });
  });

  it('returns an empty page instead of throwing when the repository fails', async () => {
    indexMock.mockRejectedValue(new Error('boom'));

    const [categories] = withSetup(() => useCategories(onRefreshTable));
    const result = await categories.getCategory();

    expect(result).toEqual({ data: [], total: 0 });
  });

  it('does not delete anything when the confirmation is dismissed', async () => {
    dismissDialog();

    const [categories] = withSetup(() => useCategories(onRefreshTable));
    await categories.deleteCategory(12);

    expect(deleteMock).not.toHaveBeenCalled();
    expect(onRefreshTable).not.toHaveBeenCalled();
  });

  it('deletes, notifies and reloads once the deletion is confirmed', async () => {
    confirmDialog();
    deleteMock.mockResolvedValue({});

    const [categories] = withSetup(() => useCategories(onRefreshTable));
    await categories.deleteCategory(12);

    expect(deleteMock).toHaveBeenCalledWith(12);
    expect(toast.success).toHaveBeenCalledWith('Categoría eliminada correctamente');
    expect(onRefreshTable).toHaveBeenCalledTimes(1);
  });

  it('does not claim success nor reload when the deletion fails', async () => {
    confirmDialog();
    deleteMock.mockRejectedValue(new Error('constraint violation'));

    const [categories] = withSetup(() => useCategories(onRefreshTable));
    await categories.deleteCategory(12);

    expect(toast.success).not.toHaveBeenCalled();
    expect(onRefreshTable).not.toHaveBeenCalled();
  });

  it('clears the selected id when opening the modal to create', () => {
    const [categories] = withSetup(() => useCategories(onRefreshTable));

    categories.openModal(ActionType.EDIT, { id: 8 });
    categories.openModal(ActionType.CREATE);

    expect(categories.currentAction.value).toBe(ActionType.CREATE);
    expect(categories.currentCategoryId.value).toBe(0);
    expect(categories.modal.value).toBe(true);
  });

  it('targets the rule modal at the given category', () => {
    const [categories] = withSetup(() => useCategories(onRefreshTable));

    categories.openRuleModal(31);

    expect(categories.currentCategoryId.value).toBe(31);
    expect(categories.ruleModal.value).toBe(true);
    expect(categories.modal.value).toBe(false);
  });

  it('reloads the table when a nested filter field changes', async () => {
    const [categories] = withSetup(() => useCategories(onRefreshTable));
    expect(onRefreshTable).not.toHaveBeenCalled();

    categories.filterCategory.value.search = 'farmacia';
    await nextTick();

    expect(onRefreshTable).toHaveBeenCalledTimes(1);
  });
});
