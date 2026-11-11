import { onMounted, ref, type Ref } from "vue";
import { useToast } from "vue-toastification";
import CategoryRepository from "@/repositories/CategoryRepository";
import ShoppingRepository from "@/repositories/ShoppingRepository";
import type { ICategory } from "@/interfaces/ICategory";
import type { IFoodBudget, IFoodBudgetPayload } from "@/interfaces/IShopping";

/**
 * Presupuesto de comida: monto mensual explícito + alcance de categorías.
 *
 * Las categorías se cargan con `allTree()` porque el alcance puede elegir una
 * categoría padre y heredar sus hijas; el listado normal de categorías solo
 * devuelve hojas. La lectura del presupuesto no escribe nada en el servidor.
 */
export function useFoodBudget(onSaved: () => void | Promise<void>) {
    const toast = useToast();

    const budget: Ref<IFoodBudget | null> = ref(null);
    const categories: Ref<ICategory[]> = ref([]);
    const categoriesLoading = ref(false);
    const categoriesError = ref<string | null>(null);
    const saving = ref(false);

    const loadBudget = async () => {
        try {
            const { data } = await ShoppingRepository.foodBudget();
            budget.value = (data as { data: IFoodBudget }).data;
        } catch {
            budget.value = null;
        }
    };

    const loadCategories = async () => {
        categoriesLoading.value = true;
        categoriesError.value = null;

        try {
            const { data } = await CategoryRepository.allTree();
            categories.value = (data as ICategory[]).filter((category) => category.type === 'expense');
        } catch {
            categories.value = [];
            categoriesError.value = 'No pudimos cargar tus categorías.';
        } finally {
            categoriesLoading.value = false;
        }
    };

    /** Resuelve si guardó, para cerrar la hoja solo en éxito. */
    const save = async (payload: IFoodBudgetPayload): Promise<boolean> => {
        saving.value = true;

        try {
            const { data } = await ShoppingRepository.updateFoodBudget(payload);
            budget.value = (data as { data: IFoodBudget }).data;
            toast.success('Presupuesto de comida actualizado');
            await onSaved();
            return true;
        } catch {
            toast.error('No pudimos guardar el presupuesto. Intenta de nuevo.');
            return false;
        } finally {
            saving.value = false;
        }
    };

    onMounted(loadBudget);

    return { budget, categories, categoriesLoading, categoriesError, saving, loadBudget, loadCategories, save };
}
