import { onMounted, ref, type Ref } from "vue";
import { useToast } from "vue-toastification";
import CategoryRepository from "@/repositories/CategoryRepository";
import ShoppingRepository from "@/repositories/ShoppingRepository";
import type { ICategory } from "@/interfaces/ICategory";
import type { IGroceryBudgetLink } from "@/interfaces/IShopping";

/**
 * Which category caps the grocery list, and the way to change it.
 *
 * The plan only carries the category name once the ceiling is `set`; for an
 * `unbudgeted` link it carries none, so the strip reads the link itself to say
 * which category has no budget.
 *
 * @param onSaved Called after the link is saved, so the owner can refetch the plan.
 */
export function useGroceryBudgetLink(onSaved: () => void | Promise<void>) {
    const toast = useToast();

    const link: Ref<IGroceryBudgetLink | null> = ref(null);
    const categories: Ref<ICategory[]> = ref([]);
    const categoriesLoading = ref(false);
    const categoriesError = ref<string | null>(null);
    const saving = ref(false);

    const loadLink = async () => {
        try {
            const { data } = await ShoppingRepository.groceryBudgetLink();
            link.value = (data as { data: IGroceryBudgetLink }).data;
        } catch {
            // Not knowing the name is a worse reason to hide the strip than the
            // plain wording it falls back to.
            link.value = null;
        }
    };

    const loadCategories = async () => {
        categoriesLoading.value = true;
        categoriesError.value = null;

        try {
            const { data } = await CategoryRepository.all();
            categories.value = (data as ICategory[]).filter((category) => category.type === 'expense');
        } catch {
            categories.value = [];
            categoriesError.value = 'No pudimos cargar tus categorías.';
        } finally {
            categoriesLoading.value = false;
        }
    };

    /** Resolves to whether it saved, so the sheet closes only on success. */
    const save = async (categoryId: number): Promise<boolean> => {
        saving.value = true;

        try {
            const { data } = await ShoppingRepository.updateGroceryBudgetLink(categoryId);
            link.value = (data as { data: IGroceryBudgetLink }).data;
            toast.success('Categoría elegida');
            await onSaved();
            return true;
        } catch {
            toast.error('No pudimos guardar la categoría. Intenta de nuevo.');
            return false;
        } finally {
            saving.value = false;
        }
    };

    onMounted(loadLink);

    return { link, categories, categoriesLoading, categoriesError, saving, loadLink, loadCategories, save };
}
