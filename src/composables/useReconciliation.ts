import { computed, onMounted, ref, type Ref } from "vue";
import { useToast } from "vue-toastification";
import ReconciliationRepository from "@/repositories/ReconciliationRepository";
import type {
    IReconciliationCandidate,
    IReconciliationCandidateList
} from "@/interfaces/IReconciliation";

/** HTTP 409: someone already answered this one, most likely another tab. */
const ALREADY_RESOLVED = 409;

export function useReconciliation() {
    const toast = useToast();

    const loading = ref(false);
    const error = ref<string | null>(null);

    /** Pairs the system could not settle on its own. These need an answer. */
    const candidates: Ref<IReconciliationCandidate[]> = ref([]);

    /**
     * Pairs the system merged by itself.
     *
     * This list is what makes deciding without asking legitimate: the totals
     * already changed, so the user has to be able to see what changed them and
     * put it back.
     */
    const autoMerged: Ref<IReconciliationCandidate[]> = ref([]);

    /**
     * Which rows are mid-request, by candidate id.
     *
     * A single boolean would disable the whole list while one card resolves. The
     * screen exists to clear a backlog, so the other cards stay usable.
     */
    const resolving: Ref<number[]> = ref([]);

    const isResolving = (id: number) => resolving.value.includes(id);

    const pendingCount = computed(() => candidates.value.length);
    const autoMergedCount = computed(() => autoMerged.value.length);
    const hasNothingToShow = computed(() => pendingCount.value === 0 && autoMergedCount.value === 0);

    const load = async () => {
        loading.value = true;
        error.value = null;

        try {
            const [pending, merged] = await Promise.all([
                ReconciliationRepository.pending(),
                ReconciliationRepository.autoMerged()
            ]);

            candidates.value = (pending.data as IReconciliationCandidateList).data;
            autoMerged.value = (merged.data as IReconciliationCandidateList).data;
        } catch {
            candidates.value = [];
            autoMerged.value = [];
            error.value = 'No pudimos cargar los posibles duplicados. Intenta de nuevo.';
        } finally {
            loading.value = false;
        }
    };

    const dropFrom = (list: Ref<IReconciliationCandidate[]>, id: number) => {
        list.value = list.value.filter((candidate) => candidate.id !== id);
    };

    /**
     * Runs one decision and takes the card off its list.
     *
     * The card is removed only after the API answers, never optimistically. This
     * screen changes what the reports count, and a card that disappears on a
     * request that then fails would leave the user believing they resolved
     * something they did not.
     */
    const resolve = async (
        id: number,
        list: Ref<IReconciliationCandidate[]>,
        call: (id: number) => Promise<unknown>,
        done: string
    ) => {
        if (isResolving(id)) {
            return;
        }

        resolving.value = [...resolving.value, id];

        try {
            await call(id);
            dropFrom(list, id);
            toast.success(done);
        } catch (thrown: unknown) {
            const status = (thrown as { response?: { status?: number } })?.response?.status;

            if (status === ALREADY_RESOLVED) {
                // Ya resuelto en otra pestaña. Sacarlo de la lista es la correccion,
                // no el error: el estado del servidor es el bueno.
                dropFrom(list, id);
                toast.info('Ese par ya había sido resuelto.');

                return;
            }

            toast.error('No pudimos guardar tu respuesta. Intenta de nuevo.');
        } finally {
            resolving.value = resolving.value.filter((pending) => pending !== id);
        }
    };

    const confirm = (id: number) =>
        resolve(id, candidates, ReconciliationRepository.confirm, 'Movimiento unificado. Deja de contar dos veces.');

    const reject = (id: number) =>
        resolve(id, candidates, ReconciliationRepository.reject, 'Marcados como movimientos distintos.');

    const undo = (id: number) =>
        resolve(id, autoMerged, ReconciliationRepository.undo, 'Separados. Los dos vuelven a contar.');

    onMounted(load);

    return {
        loading,
        error,
        candidates,
        autoMerged,
        pendingCount,
        autoMergedCount,
        hasNothingToShow,
        // El recibo de lo unificado recibe la lista entera y decide por tarjeta, asi
        // que necesita los ids y no el predicado.
        resolving,
        isResolving,
        load,
        confirm,
        reject,
        undo,
    };
}
