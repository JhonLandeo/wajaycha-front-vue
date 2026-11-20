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
                <Field label="Producto" :error="productError">
                    <template #default>
                        <p v-if="habit && product" class="min-h-11 py-2.5 text-sm font-semibold text-ink">
                            {{ product.name }}
                        </p>
                        <button v-else type="button" :aria-label="product ? `Cambiar producto: ${product.name}` : 'Elegir producto'"
                            class="form-input flex min-h-11 w-full items-center justify-between gap-3 rounded-xl text-left text-sm"
                            :class="{ 'border-danger': productError }" @click="picking = true">
                            <span class="min-w-0 truncate" :class="product ? 'font-semibold' : 'text-ink-faint'">
                                {{ product ? product.name : 'Elegir producto' }}
                            </span>
                            <v-icon name="hi-chevron-right" scale="0.8" aria-hidden="true" />
                        </button>
                    </template>
                </Field>

                <Field label="Cantidad por semana" :input-id="quantityId" :error="quantityError">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            v-model="quantity" type="number" inputmode="decimal" step="any"
                            class="form-input min-h-11 w-full rounded-xl text-sm" />
                    </template>
                </Field>

                <Field label="Unidad" :input-id="unitId" :error="serverErrors.unit"
                    hint="Es la unidad del producto y no se cambia.">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            :value="product?.unit ?? ''" type="text" readonly
                            class="form-input min-h-11 w-full cursor-not-allowed rounded-xl bg-surface-raised text-sm" />
                    </template>
                </Field>
            </div>
        </template>
    </ModalDialog>
</template>

<script lang="ts" setup>
import { computed, ref, useId } from "vue";
import ModalDialog from "@/components/ModalDialog.vue";
import Field from "@/components/Field.vue";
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
