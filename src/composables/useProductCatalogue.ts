import { computed, onMounted, ref, type Ref } from "vue";
import { useToast } from "vue-toastification";
import ShoppingRepository from "@/repositories/ShoppingRepository";
import type { IProduct, IProductPayload } from "@/interfaces/IShopping";
import { validationErrorsOf } from "@/utils/apiErrors";
import { SHOPPING_UNITS, matchesSearch } from "@/utils/shoppingFormat";

/** Key for an error that belongs to no field. */
const GENERAL = '_';

const byName = (a: IProduct, b: IProduct) => a.name.localeCompare(b.name, 'es');

/**
 * The catalogue the user can see (the shared one plus their own products), with
 * the search the picker needs and the "create my own" flow.
 */
export function useProductCatalogue() {
    const toast = useToast();

    const products: Ref<IProduct[]> = ref([]);
    const loading = ref(true);
    const error = ref<string | null>(null);
    const query = ref('');

    const creating = ref(false);
    const createErrors = ref<Record<string, string>>({});

    const filtered = computed(() =>
        products.value.filter((product) => matchesSearch(product.name, query.value))
    );

    const load = async () => {
        loading.value = true;
        error.value = null;

        try {
            const { data } = await ShoppingRepository.products();
            products.value = (data as { data: IProduct[] }).data;
        } catch {
            products.value = [];
            error.value = 'No pudimos cargar los productos.';
        } finally {
            loading.value = false;
        }
    };

    /**
     * The checks that can be answered without the API run first and send
     * nothing. Resolves to the created product, or `null` with `createErrors`
     * filled in, so the sheet can stay open on the same input.
     */
    const create = async (payload: IProductPayload): Promise<IProduct | null> => {
        const name = payload.name.trim();
        createErrors.value = {};

        if (name === '') {
            createErrors.value = { name: 'Escribe un nombre.' };
            return null;
        }

        if (!SHOPPING_UNITS.includes(payload.unit)) {
            createErrors.value = { unit: 'Elige una unidad válida.' };
            return null;
        }

        creating.value = true;

        try {
            const { data } = await ShoppingRepository.storeProduct({ name, unit: payload.unit });
            const created = (data as { data: IProduct }).data;
            products.value = [...products.value, created].sort(byName);
            toast.success('Producto creado');
            return created;
        } catch (e) {
            const fields = validationErrorsOf(e);
            createErrors.value = Object.keys(fields).length > 0
                ? fields
                : { [GENERAL]: 'No pudimos crear el producto. Intenta de nuevo.' };
            return null;
        } finally {
            creating.value = false;
        }
    };

    onMounted(load);

    return { products, loading, error, query, filtered, load, creating, createErrors, create };
}
