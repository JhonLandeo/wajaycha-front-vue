import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { nextTick } from 'vue';
import { withSetup } from '../helpers/withSetup';
import ParetoClassificationRepository from '@/repositories/ParetoClassificationRepository';
import CategoryRepository from '@/repositories/CategoryRepository';
import { usePareto, ActionType } from '@/composables/usePareto';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));

vi.mock('@/repositories/ParetoClassificationRepository', () => ({
  default: { index: vi.fn() }
}));

vi.mock('@/repositories/CategoryRepository', () => ({
  default: { patchPareto: vi.fn() }
}));

const indexMock = ParetoClassificationRepository.index as Mock;
const patchParetoMock = CategoryRepository.patchPareto as Mock;

describe('usePareto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    indexMock.mockResolvedValue({ data: { data: [], total: 0 } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the active month and year filters to the repository', async () => {
    const [pareto] = withSetup(() => usePareto());
    pareto.filterMonth.value = 3;
    pareto.filterYear.value = 2025;

    await pareto.getParetoClassification({ per_page: 25, page: 2 });

    expect(indexMock).toHaveBeenCalledWith({
      per_page: 25,
      page: 2,
      month: 3,
      year: 2025
    });
  });

  it('ignores a second fetch while the first one is still in flight', async () => {
    let releaseFirstCall!: (value: unknown) => void;
    indexMock.mockReturnValueOnce(new Promise((resolve) => { releaseFirstCall = resolve; }));

    const [pareto] = withSetup(() => usePareto());

    const inFlight = pareto.getParetoClassification();
    const ignored = pareto.getParetoClassification();

    expect(indexMock).toHaveBeenCalledTimes(1);
    expect(await ignored).toBeUndefined();

    releaseFirstCall({ data: { data: [], total: 0 } });
    await inFlight;
  });

  it('reads the report-wide totals off the first band', async () => {
    indexMock.mockResolvedValue({
      data: {
        data: [
          { id: 1, name: 'Fijos', total_income: 4232.62, total_budgeted: 1724.8 },
          { id: 2, name: 'Variables', total_income: 4232.62, total_budgeted: 1724.8 }
        ],
        total: 2
      }
    });

    const [pareto] = withSetup(() => usePareto());
    await pareto.getParetoClassification();

    expect(pareto.totalIncome.value).toBe(4232.62);
    expect(pareto.totalBudgeted.value).toBe(1724.8);
  });

  it('falls back to zero totals when the report is empty', async () => {
    const [pareto] = withSetup(() => usePareto());
    await pareto.getParetoClassification();

    expect(pareto.totalIncome.value).toBe(0);
    expect(pareto.totalBudgeted.value).toBe(0);
  });

  it('falls back to zero when a deployed backend omits total_budgeted', async () => {
    // El escenario exacto del 2026-08-19: frontend nuevo, backend viejo.
    indexMock.mockResolvedValue({
      data: { data: [{ id: 1, name: 'Fijos', total_income: 4232.62 }], total: 1 }
    });

    const [pareto] = withSetup(() => usePareto());
    await pareto.getParetoClassification();

    expect(pareto.totalIncome.value).toBe(4232.62);
    expect(pareto.totalBudgeted.value).toBe(0);
  });

  it('exposes the fetched rows and clears loading on success', async () => {
    const rows = [{ id: 1, name: 'A' }, { id: 2, name: 'B' }];
    indexMock.mockResolvedValue({ data: { data: rows, total: 2 } });

    const [pareto] = withSetup(() => usePareto());
    await pareto.getParetoClassification();

    expect(pareto.paretoData.value).toEqual(rows);
    expect(pareto.loading.value).toBe(false);
  });

  it('warns the user and releases loading when the repository fails', async () => {
    indexMock.mockRejectedValue(new Error('network down'));

    const [pareto] = withSetup(() => usePareto());
    await pareto.getParetoClassification();

    expect(toast.error).toHaveBeenCalledWith('Error al cargar las clasificaciones');
    expect(pareto.loading.value).toBe(false);
  });

  it('is fetchable again after a failure', async () => {
    indexMock.mockRejectedValueOnce(new Error('network down'));

    const [pareto] = withSetup(() => usePareto());
    await pareto.getParetoClassification();
    await pareto.getParetoClassification();

    expect(indexMock).toHaveBeenCalledTimes(2);
  });

  it('reloads the table even when reassigning a category fails', async () => {
    patchParetoMock.mockRejectedValue(new Error('rejected'));

    const [pareto] = withSetup(() => usePareto());
    await pareto.handleCategoryReassigned({ categoryId: 7, newParetoId: 2 });

    expect(toast.error).toHaveBeenCalledWith('Error al reasignar la categoría');
    expect(indexMock).toHaveBeenCalledTimes(1);
  });

  it('reloads the table after a successful reassignment', async () => {
    patchParetoMock.mockResolvedValue({});

    const [pareto] = withSetup(() => usePareto());
    await pareto.handleCategoryReassigned({ categoryId: 7, newParetoId: 2 });

    expect(patchParetoMock).toHaveBeenCalledWith(7, 2);
    expect(toast.success).toHaveBeenCalledWith('Categoría reasignada correctamente');
    expect(indexMock).toHaveBeenCalledTimes(1);
  });

  it('clears the selected id when opening the modal to create', () => {
    const [pareto] = withSetup(() => usePareto());

    pareto.openModal(ActionType.EDIT, { id: 42 });
    pareto.openModal(ActionType.CREATE);

    expect(pareto.currentAction.value).toBe(ActionType.CREATE);
    expect(pareto.currentParetoId.value).toBe(0);
    expect(pareto.modal.value).toBe(true);
  });

  it('carries the selected id when opening the modal to edit', () => {
    const [pareto] = withSetup(() => usePareto());

    pareto.openModal(ActionType.EDIT, { id: 42 });

    expect(pareto.currentAction.value).toBe(ActionType.EDIT);
    expect(pareto.currentParetoId.value).toBe(42);
  });

  it('offers years from 2024 up to next year', () => {
    const [pareto] = withSetup(() => usePareto());
    const nextYear = new Date().getFullYear() + 1;

    expect(pareto.years.value[0]).toBe(2024);
    expect(pareto.years.value.at(-1)).toBe(nextYear);
  });

  it('reloads the table when a date filter changes', async () => {
    const [pareto] = withSetup(() => usePareto());
    expect(indexMock).not.toHaveBeenCalled();

    pareto.filterMonth.value = 6;
    await nextTick();

    expect(indexMock).toHaveBeenCalledTimes(1);
  });

  it('selects a category for editing without touching the pareto modal', () => {
    const [pareto] = withSetup(() => usePareto());

    pareto.handleEditCategory({ id: 9 } as never);

    expect(pareto.currentCategoryIdForEdit.value).toBe(9);
    expect(pareto.categoryModal.value).toBe(true);
    expect(pareto.modal.value).toBe(false);
  });
});
