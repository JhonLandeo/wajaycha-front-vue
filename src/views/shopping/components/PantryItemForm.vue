<!--
    Agregar o editar un item de la despensa, en ModalDialog (pantalla completa
    bajo `sm`). Elegir producto es un PASO del propio formulario y no otro
    overlay encima: ver ProductPicker.

    La unidad no se elige: la fija el producto. La API la compara contra la
    canonica del producto y rechaza cualquier otra con un 422.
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
                    <button type="button" :aria-label="product ? `Cambiar producto: ${product.name}` : 'Elegir producto'"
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
                        {{ product ? `Cantidad (${product.unit})` : 'Cantidad' }}
                    </label>
                    <input :id="quantityId" v-model="quantity" type="number" inputmode="decimal" step="any"
                        class="form-input min-h-[44px] w-full rounded-xl text-sm"
                        :class="{ 'border-red-500': quantityError }" />
                    <p v-if="product" class="mt-1 text-xs text-gray-500 dark:text-neutral-400">Unidad: {{ product.unit }}</p>
                    <p v-if="quantityError" class="mt-1 text-xs text-red-500">{{ quantityError }}</p>
                    <p v-if="serverErrors.unit" class="mt-1 text-xs text-red-500">{{ serverErrors.unit }}</p>
                </div>

                <div>
                    <label :for="sourceId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
                        Cómo lo conseguiste
                    </label>
                    <select :id="sourceId" v-model="source" class="form-input min-h-[44px] w-full rounded-xl text-sm">
                        <option v-for="option in ACQUISITION_SOURCES" :key="option.value" :value="option.value">
                            {{ option.label }}
                        </option>
                    </select>
                    <p v-if="serverErrors.acquisition_source" class="mt-1 text-xs text-red-500">
                        {{ serverErrors.acquisition_source }}
                    </p>
                </div>

                <div>
                    <label :for="expiryId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
                        Vence (opcional)
                    </label>
                    <input :id="expiryId" v-model="expiresOn" type="date" class="form-input min-h-[44px] w-full rounded-xl text-sm" />
                    <p v-if="serverErrors.expires_on" class="mt-1 text-xs text-red-500">{{ serverErrors.expires_on }}</p>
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
    AcquisitionSource,
    IPantryItem,
    IPantryItemPayload,
    IProduct,
    IProductPayload
} from "@/interfaces/IShopping";
import { ACQUISITION_SOURCES, toDateInput } from "@/utils/shoppingFormat";

const props = defineProps<{
    /** `null` to add; the stored item to edit. */
    item: IPantryItem | null;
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
    (e: 'save', payload: IPantryItemPayload): void;
}>();

const query = defineModel<string>('query', { default: '' });

const quantityId = useId();
const sourceId = useId();
const expiryId = useId();

/**
 * The stored row carries its product on the list but not on a create or update
 * answer. When it is missing, the catalogue is searched; when that fails too the
 * item stays editable under a neutral name and its own unit.
 */
const initialProduct = (): IProduct | null => {
    const item = props.item;

    if (!item) return null;

    return (
        item.product ??
        props.products.find((candidate) => candidate.id === item.product_id) ?? {
            id: item.product_id,
            user_id: null,
            slug: null,
            name: `Producto #${item.product_id}`,
            unit: item.unit,
            is_active: true
        }
    );
};

const product = ref<IProduct | null>(initialProduct());
const quantity = ref<string>(props.item ? String(Number(props.item.quantity)) : '');
const source = ref<AcquisitionSource>(props.item?.acquisition_source ?? 'purchased');
const expiresOn = ref(toDateInput(props.item?.expires_on));

const picking = ref(false);
const localErrors = ref<{ product?: string; quantity?: string }>({});

const title = computed(() => {
    if (picking.value) return 'Elegir producto';

    return props.item ? 'Editar item de la despensa' : 'Agregar a la despensa';
});

const productError = computed(() => localErrors.value.product ?? props.serverErrors.product_id);
const quantityError = computed(() => localErrors.value.quantity ?? props.serverErrors.quantity);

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

    emit('save', {
        product_id: product.value.id,
        quantity: amount,
        unit: product.value.unit,
        acquisition_source: source.value,
        expires_on: expiresOn.value === '' ? null : expiresOn.value
    });
};
</script>
