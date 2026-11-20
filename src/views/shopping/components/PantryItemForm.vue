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
                <Field label="Producto" :error="productError">
                    <template #default>
                        <button type="button" :aria-label="product ? `Cambiar producto: ${product.name}` : 'Elegir producto'"
                            class="form-input flex min-h-11 w-full items-center justify-between gap-3 rounded-xl text-left text-sm"
                            :class="{ 'border-danger': productError }" @click="picking = true">
                            <span class="min-w-0 truncate" :class="product ? 'font-semibold' : 'text-ink-faint'">
                                {{ product ? product.name : 'Elegir producto' }}
                            </span>
                            <v-icon name="hi-chevron-right" scale="0.8" aria-hidden="true" />
                        </button>
                    </template>
                </Field>

                <Field :label="product ? `Cantidad (${product.unit})` : 'Cantidad'" :input-id="quantityId"
                    :error="quantityError" :hint="product ? `Unidad: ${product.unit}` : ''">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            v-model="quantity" type="number" inputmode="decimal" step="any"
                            class="form-input min-h-11 w-full rounded-xl text-sm" />
                    </template>
                </Field>
                <p v-if="serverErrors.unit" role="alert" class="text-xs text-danger">{{ serverErrors.unit }}</p>

                <Field label="Cómo lo conseguiste" :input-id="sourceId" :error="serverErrors.acquisition_source">
                    <template #default="{ id, invalid }">
                        <BaseSelect v-model="source" :options="ACQUISITION_SOURCES" :input-id="id"
                            class="w-full" :invalid="invalid" aria-label="Cómo lo conseguiste" />
                    </template>
                </Field>

                <Field label="Vence (opcional)" :input-id="expiryId" :error="serverErrors.expires_on">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            v-model="expiresOn" type="date" class="form-input min-h-11 w-full rounded-xl text-sm" />
                    </template>
                </Field>
            </div>
        </template>
    </ModalDialog>
</template>

<script lang="ts" setup>
import { computed, ref, useId } from "vue";
import ModalDialog from "@/components/ModalDialog.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import Field from "@/components/Field.vue";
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
