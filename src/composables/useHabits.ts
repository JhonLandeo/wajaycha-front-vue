import { onMounted, ref, type Ref } from "vue";
import { useToast } from "vue-toastification";
import ShoppingRepository from "@/repositories/ShoppingRepository";
import type { IConsumptionHabit, IConsumptionHabitPayload } from "@/interfaces/IShopping";
import { validationErrorsOf } from "@/utils/apiErrors";

/**
 * The consumption habits and their writes. Every write refreshes the list from the API
 * instead of patching it locally: the API returns the stored row without its
 * product, and the list is the only answer that has it.
 */
export function useHabits() {
    const toast = useToast();

    const habits: Ref<IConsumptionHabit[]> = ref([]);
    const loading = ref(true);
    const error = ref<string | null>(null);

    const saving = ref(false);
    const formErrors = ref<Record<string, string>>({});

    const load = async () => {
        loading.value = true;
        error.value = null;

        try {
            const { data } = await ShoppingRepository.habits();
            habits.value = (data as { data: IConsumptionHabit[] }).data;
        } catch {
            habits.value = [];
            error.value = 'No pudimos cargar tus hábitos.';
        } finally {
            loading.value = false;
        }
    };

    const clearFormErrors = () => {
        formErrors.value = {};
    };

    /** Resolves to whether it saved, so the form closes only on success. */
    const save = async (payload: IConsumptionHabitPayload, id?: number): Promise<boolean> => {
        saving.value = true;
        clearFormErrors();

        try {
            if (id === undefined) {
                await ShoppingRepository.storeHabit(payload);
            } else {
                await ShoppingRepository.updateHabit(id, payload);
            }

            toast.success(id === undefined ? 'Hábito guardado' : 'Hábito actualizado');
            await load();
            return true;
        } catch (e) {
            formErrors.value = validationErrorsOf(e);

            if (Object.keys(formErrors.value).length === 0) {
                toast.error('No pudimos guardar el hábito. Intenta de nuevo.');
            }

            return false;
        } finally {
            saving.value = false;
        }
    };

    const remove = async (id: number): Promise<boolean> => {
        saving.value = true;

        try {
            await ShoppingRepository.deleteHabit(id);
            toast.success('Hábito eliminado');
            await load();
            return true;
        } catch {
            toast.error('No pudimos eliminar el hábito. Intenta de nuevo.');
            return false;
        } finally {
            saving.value = false;
        }
    };

    onMounted(load);

    return { habits, loading, error, saving, formErrors, load, save, remove, clearFormErrors };
}
