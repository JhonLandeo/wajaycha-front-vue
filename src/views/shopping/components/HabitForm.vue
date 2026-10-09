<!--
    Declarar o editar un habito de consumo semanal, en ModalDialog.

    La unidad es la del producto y no se edita: la API la compara con la
    canonica y rechaza cualquier otra. En edicion el producto tampoco cambia: hay
    un habito por producto, y moverlo a uno que ya tiene habito choca con el
    indice unico. Para cambiar de producto se borra y se declara de nuevo.
-->
<template>
    <ModalDialog :title="title" :hide-footer="picking" :loading="saving" @close="emit('close')" @ok="onOk">
        <template #body>
            <ProductPicker v-if="picking" v-model:query="query" :products="products" :loading="catalogueLoading"
                :error="catalogueError" :creating="creating" :create-errors="createErrors"
                :create-product="createProduct" @pick="onPick" @cancel="picking = false" @retry="emit('retry')" />

            <div v-else class="space-y-4">
                <div>
                    <p class="mb-1.5 text-sm font-semibold text-gray-700 dark:text-neutral-300">Producto</p>
                    <p v-if="habit && product" class="min-h-[44px] py-2.5 text-sm font-semibold text-gray-900 dark:text-neutral-100">
                        {{ product.name }}
                    </p>
                    <button v-else type="button" :aria-label="product ? `Cambiar producto: ${product.name}` : 'Elegir producto'"
                        class="form-input flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl text-left text-sm"
                        :class="{ 'border-red-500': productError }" @click="picking = true">
                        <span class="min-w-0 truncate" :class="product ? 'font-semibold' : 'text-gray-400'">
                            {{ product ? product.name : 'Elegir producto' }}
                        </span>
                        <v-icon name="hi-chevron-right" scale="0.8" aria-hidden="true" />
                    </button>
                    <p v-if="productError" class="mt-1 text-xs text-red-500">{{ productError }}</p>
                </div>

                <div>
                    <label :for="quantityId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
                        Cantidad por semana
                    </label>
                    <input :id="quantityId" v-model="quantity" type="number" inputmode="decimal" step="any"
                        class="form-input min-h-[44px] w-full rounded-xl text-sm"
                        :class="{ 'border-red-500': quantityError }" />
                    <p v-if="quantityError" class="mt-1 text-xs text-red-500">{{ quantityError }}</p>
                </div>

                <div>
                    <label :for="unitId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Unidad</label>
                    <input :id="unitId" :value="product?.unit ?? ''" type="text" readonly
                        class="form-input min-h-[44px] w-full cursor-not-allowed rounded-xl bg-gray-50 text-sm dark:bg-neutral-900" />
                    <p class="mt-1 text-xs text-gray-500 dark:text-neutral-400">Es la unidad del producto y no se cambia.</p>
                    <p v-if="serverErrors.unit" class="mt-1 text-xs text-red-500">{{ serverErrors.unit }}</p>
                </div>
            </div>
        </template>
    </ModalDialog>
</template>

<script lang="ts" setup>
import { computed, ref, useId } from "vue";
import ModalDialog from "@/components/ModalDialog.vue";
import ProductPicker from "@/views/shopping/components/ProductPicker.vue";
import type {
    IConsumptionHabit,
    IConsumptionHabitPayload,
    IProduct,
    IProductPayload
} from "@/interfaces/IShopping";

const props = defineProps<{
    /** `null` to add; the stored habit to edit. */
    habit: IConsumptionHabit | null;
    products: IProduct[];
    catalogueLoading: boolean;
    catalogueError: string | null;
    creating: boolean;
    createErrors: Record<string, string>;
    createProduct: (payload: IProductPayload) => Promise<IProduct | null>;
    saving: boolean;
    /** Field errors of a 422, keyed by the API's own field names. */
    serverErrors: Record<string, string>;
}>();

const emit = defineEmits<{
    (e: 'close'): void;
    (e: 'retry'): void;
    (e: 'save', payload: IConsumptionHabitPayload): void;
}>();

const query = defineModel<string>('query', { default: '' });

const quantityId = useId();
const unitId = useId();

/** Same fallback chain as the pantry form: carried product, catalogue, neutral name. */
const initialProduct = (): IProduct | null => {
    const habit = props.habit;

    if (!habit) return null;

    return (
        habit.product ??
        props.products.find((candidate) => candidate.id === habit.product_id) ?? {
            id: habit.product_id,
            user_id: null,
            slug: null,
            name: `Producto #${habit.product_id}`,
            unit: habit.unit,
            is_active: true
        }
    );
};

const product = ref<IProduct | null>(initialProduct());
const quantity = ref<string>(props.habit ? String(Number(props.habit.weekly_quantity)) : '');

const picking = ref(false);
const localErrors = ref<{ product?: string; quantity?: string }>({});

const title = computed(() => {
    if (picking.value) return 'Elegir producto';

    return props.habit ? 'Editar hábito' : 'Declarar hábito';
});

const productError = computed(() => localErrors.value.product ?? props.serverErrors.product_id);
const quantityError = computed(() => localErrors.value.quantity ?? props.serverErrors.weekly_quantity);

const onPick = (picked: IProduct) => {
    product.value = picked;
    picking.value = false;
};

const onOk = () => {
    // Enter inside the picker also reaches the dialog's own submit: ignore it.
    if (picking.value) return;

    const amount = Number(quantity.value);
    const errors: { product?: string; quantity?: string } = {};

    if (!product.value) errors.product = 'Elige un producto.';
    if (quantity.value === '' || !Number.isFinite(amount) || amount <= 0) {
        errors.quantity = 'Ingresa una cantidad mayor que 0.';
    }

    localErrors.value = errors;

    if (!product.value || errors.quantity) return;

    emit('save', { product_id: product.value.id, weekly_quantity: amount, unit: product.value.unit });
};
</script>
