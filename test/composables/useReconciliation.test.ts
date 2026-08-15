import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { withSetup } from '../helpers/withSetup';
import ReconciliationRepository from '@/repositories/ReconciliationRepository';
import { useReconciliation } from '@/composables/useReconciliation';
import type { IReconciliationCandidate } from '@/interfaces/IReconciliation';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));

vi.mock('@/repositories/ReconciliationRepository', () => ({
  default: {
    pending: vi.fn(),
    confirm: vi.fn(),
    reject: vi.fn(),
    autoMerged: vi.fn(),
    undo: vi.fn()
  }
}));

const pendingMock = ReconciliationRepository.pending as Mock;
const confirmMock = ReconciliationRepository.confirm as Mock;
const rejectMock = ReconciliationRepository.reject as Mock;
const autoMergedMock = ReconciliationRepository.autoMerged as Mock;
const undoMock = ReconciliationRepository.undo as Mock;

const candidate = (id: number): IReconciliationCandidate => ({
  id,
  detected_at: '2026-08-12T14:00:00.000Z',
  transaction: {
    id: id * 10,
    amount: '25.50',
    type_transaction: 'expense',
    date_operation: '2026-08-10T14:31:00.000Z',
    source_type: 'import_app',
    description: 'JUAN PEREZ RODRIGUEZ',
    message: null
  },
  candidate: {
    id: id * 10 + 1,
    amount: '25.50',
    type_transaction: 'expense',
    date_operation: '2026-08-10T14:30:00.000Z',
    source_type: 'capture',
    description: 'bodega de la esquina',
    message: null
  }
});

const listing = (...ids: number[]) => ({ data: { data: ids.map(candidate) } });

const httpError = (status: number) => Object.assign(new Error('falló'), { response: { status } });

describe('useReconciliation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pendingMock.mockResolvedValue(listing(1, 2));
    autoMergedMock.mockResolvedValue(listing(7));
    confirmMock.mockResolvedValue({ data: {} });
    rejectMock.mockResolvedValue({ data: {} });
    undoMock.mockResolvedValue({ data: {} });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('carga las dos listas al montar', async () => {
    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    expect(state.pendingCount.value).toBe(2);
    expect(state.autoMergedCount.value).toBe(1);
    expect(state.candidates.value[0].candidate.description).toBe('bodega de la esquina');
  });

  it('no dice que no hay nada cuando solo hay unificados automáticos', async () => {
    pendingMock.mockResolvedValue({ data: { data: [] } });

    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    // Lo que el sistema unificó solo tiene que verse igual: ya cambió los totales.
    expect(state.pendingCount.value).toBe(0);
    expect(state.hasNothingToShow.value).toBe(false);
  });

  it('expone un error legible y deja reintentar cuando la carga falla', async () => {
    pendingMock.mockRejectedValueOnce(new Error('caída'));

    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    expect(state.error.value).toContain('No pudimos cargar');
    expect(state.candidates.value).toEqual([]);
    expect(state.autoMerged.value).toEqual([]);

    pendingMock.mockResolvedValueOnce(listing(1));
    await state.load();

    expect(state.error.value).toBeNull();
    expect(state.pendingCount.value).toBe(1);
  });

  it('separa un par que el sistema había unificado', async () => {
    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    await state.undo(7);

    expect(undoMock).toHaveBeenCalledWith(7);
    expect(state.autoMergedCount.value).toBe(0);
    // La lista pendiente no se toca: son dos colas distintas.
    expect(state.pendingCount.value).toBe(2);
  });

  it('conserva el unificado cuando separar falla', async () => {
    undoMock.mockRejectedValueOnce(Object.assign(new Error('falló'), { response: { status: 500 } }));

    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    await state.undo(7);

    expect(state.autoMergedCount.value).toBe(1);
    expect(toast.error).toHaveBeenCalled();
  });

  it('saca la tarjeta de la lista recién cuando el servidor confirmó', async () => {
    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    await state.confirm(1);

    expect(confirmMock).toHaveBeenCalledWith(1);
    expect(state.candidates.value.map((c) => c.id)).toEqual([2]);
    expect(toast.success).toHaveBeenCalled();
  });

  it('conserva la tarjeta cuando la respuesta falla', async () => {
    confirmMock.mockRejectedValueOnce(httpError(500));

    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    await state.confirm(1);

    // Sacarla de forma optimista dejaria al usuario creyendo que resolvio algo
    // que el servidor nunca acepto. Esta pantalla decide que se cuenta.
    expect(state.candidates.value.map((c) => c.id)).toEqual([1, 2]);
    expect(toast.error).toHaveBeenCalled();
  });

  it('descarta la tarjeta que otra pestaña ya había resuelto', async () => {
    confirmMock.mockRejectedValueOnce(httpError(409));

    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    await state.confirm(1);

    expect(state.candidates.value.map((c) => c.id)).toEqual([2]);
    expect(toast.info).toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('marca como distintos sin tocar el resto de la lista', async () => {
    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    await state.reject(2);

    expect(rejectMock).toHaveBeenCalledWith(2);
    expect(state.candidates.value.map((c) => c.id)).toEqual([1]);
  });

  it('bloquea solo la tarjeta en curso, no la lista entera', async () => {
    let release: (value: unknown) => void = () => { };
    confirmMock.mockReturnValueOnce(new Promise((resolve) => { release = resolve; }));

    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    const inFlight = state.confirm(1);

    expect(state.isResolving(1)).toBe(true);
    expect(state.isResolving(2)).toBe(false);

    release({ data: {} });
    await inFlight;

    expect(state.isResolving(1)).toBe(false);
  });

  it('ignora un segundo clic sobre la misma tarjeta', async () => {
    let release: (value: unknown) => void = () => { };
    confirmMock.mockReturnValueOnce(new Promise((resolve) => { release = resolve; }));

    const [state] = withSetup(() => useReconciliation());
    await flushPromises();

    const inFlight = state.confirm(1);
    await state.confirm(1);

    expect(confirmMock).toHaveBeenCalledTimes(1);

    release({ data: {} });
    await inFlight;
  });
});
