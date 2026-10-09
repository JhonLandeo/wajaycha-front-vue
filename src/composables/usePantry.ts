import { onMounted, ref, type Ref } from "vue";
import { useToast } from "vue-toastification";
import ShoppingRepository from "@/repositories/ShoppingRepository";
import type { IPantryItem, IPantryItemPayload } from "@/interfaces/IShopping";
import { validationErrorsOf } from "@/utils/apiErrors";

/**
 * The pantry list and its writes. Every write refreshes the list from the API
 * instead of patching it locally: the API returns the stored row without its
 * product, and the list is the only answer that has it.
 */
export function usePantry() {
    const toast = useToast();

    const items: Ref<IPantryItem[]> = ref([]);
    const loading = ref(true);
    const error = ref<string | null>(null);

    const saving = ref(false);
    const formErrors = ref<Record<string, string>>({});

    const load = async () => {
        loading.value = true;
        error.value = null;

        try {
            const { data } = await ShoppingRepository.pantryItems();
            items.value = (data as { data: IPantryItem[] }).data;
        } catch {
            items.value = [];
            error.value = 'No pudimos cargar tu despensa.';
        } finally {
            loading.value = false;
        }
    };

    const clearFormErrors = () => {
        formErrors.value = {};
    };

    /** Resolves to whether it saved, so the form closes only on success. */
    const save = async (payload: IPantryItemPayload, id?: number): Promise<boolean> => {
        saving.value = true;
        clearFormErrors();

        try {
            if (id === undefined) {
                await ShoppingRepository.storePantryItem(payload);
            } else {
                await ShoppingRepository.updatePantryItem(id, payload);
            }

            toast.success(id === undefined ? 'Agregado a tu despensa' : 'Despensa actualizada');
            await load();
            return true;
        } catch (e) {
            formErrors.value = validationErrorsOf(e);

            if (Object.keys(formErrors.value).length === 0) {
                toast.error('No pudimos guardar el item. Intenta de nuevo.');
            }

            return false;
        } finally {
            saving.value = false;
        }
    };

    const remove = async (id: number): Promise<boolean> => {
        saving.value = true;

        try {
            await ShoppingRepository.deletePantryItem(id);
            toast.success('Eliminado de tu despensa');
            await load();
            return true;
        } catch {
            toast.error('No pudimos eliminar el item. Intenta de nuevo.');
            return false;
        } finally {
            saving.value = false;
        }
    };

    onMounted(load);

    return { items, loading, error, saving, formErrors, load, save, remove, clearFormErrors };
}
