<template>
    <Modal :size="'md'" :title="transaction ? 'Editar Movimiento' : 'Nuevo Movimiento'" @ok="onSubmit"
        :loading="loadingData" @close="emit('close')">
        <template #body>
            <div class="space-y-4">
                <div v-if="hasSplits" class="rounded-xl border border-warning/30 bg-warning/10 p-3">
                    <p class="text-sm font-bold text-ink">Este movimiento está repartido</p>
                    <p class="mt-1 text-xs text-ink-muted">
                        El monto y la categoría única se ajustan desde el reparto.
                    </p>
                    <Button variant="outline" type="button" class="mt-2 w-full" @click="emit('split')">
                        Editar reparto
                    </Button>
                </div>

                <Field label="Monto" :error="errors.amount">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            v-model="amount" type="number" step="0.01" :disabled="hasSplits"
                            class="form-input w-full disabled:opacity-60" />
                    </template>
                </Field>

                <Field label="Fecha" :error="errors.date_operation">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            v-model="date_operation" type="date" class="form-input w-full" />
                    </template>
                </Field>

                <Field label="Tipo" :error="errors.type_transaction">
                    <template #default="{ id, invalid }">
                        <BaseSelect v-model="type_transaction" :input-id="id" :invalid="invalid" :options="typeOptions"
                            class="w-full" aria-label="Tipo" />
                    </template>
                </Field>

                <Field label="Categoría" :error="errors.category_id" :hint="hasSplits ? 'Se edita desde el reparto.' : ''">
                    <template #default="{ id, invalid }">
                        <BaseSelect v-model="category_id" :input-id="id" :invalid="invalid" :options="categoryOptions"
                            :filter-by="filterOptionByName" :disabled="hasSplits" class="w-full" aria-label="Categoría" />
                    </template>
                </Field>

                <Field label="Detalle" :error="errors.selectedDetail">
                    <template #default="{ id, invalid }">
                        <BaseSelect v-model="selectedDetail" :input-id="id" :invalid="invalid" :options="detailOptions"
                            :filter-by="filterOptionByName" taggable class="w-full" aria-label="Detalle" />
                    </template>
                </Field>
            </div>
        </template>
    </Modal>
</template>

<script lang="ts" setup>
import axios from "axios";
import { computed, ref, onMounted, watch } from 'vue';
import Modal from "@/components/ModalDialog.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import type { SelectOption } from "@/components/BaseSelect.vue";
import Button from "@/components/Button.vue";
import Field from "@/components/Field.vue";
import type { ICategory } from "@/interfaces/ICategory";
import type { ITransaction, ITransactionUpdateDTO } from "@/interfaces/ITransaction";
import TransactionRepository from "@/repositories/TransactionRepository";
import CategoryRepository from "@/repositories/CategoryRepository";
import DetailRepository from "@/repositories/DetailRepository";
import { useToast } from "vue-toastification";
import { filterOptionByName } from "@/utils/search";
import { useForm, useField } from 'vee-validate';
import * as yup from 'yup';

const props = defineProps<{
    transaction?: ITransaction | null
}>();

const emit = defineEmits<{
    close: [];
    saved: [];
    split: [];
}>();

const toast = useToast();
const loading = ref(false);
const loadingData = ref(false);

/**
 * Un movimiento repartido no se edita como una transacción de categoría única:
 * el monto y la categoría viven en `transaction_splits`. El modal los muestra
 * deshabilitados y remite al editor de reparto.
 */
const hasSplits = computed(() => (props.transaction?.splits?.length ?? 0) > 0);

const schema = yup.object({
    amount: yup.number().required('El monto es obligatorio').positive('El monto debe ser positivo').typeError('Monto inválido'),
    date_operation: yup.string().required('La fecha es obligatoria'),
    type_transaction: yup.string().required('El tipo es obligatorio'),
    category_id: hasSplits.value
        ? yup.number().nullable()
        : yup.number().nullable().required('La categoría es obligatoria'),
    selectedDetail: yup.mixed().required('El detalle es obligatorio'),
});

interface ITransactionForm {
    amount: number | null;
    date_operation: string;
    type_transaction: string;
    category_id: number | null;
    selectedDetail: number | string | null;
}

const { handleSubmit, errors, setErrors, setValues, resetForm } = useForm<ITransactionForm>({
    validationSchema: schema,
    initialValues: {
        amount: null,
        date_operation: new Date().toISOString().substr(0, 10),
        type_transaction: 'expense',
        category_id: null,
        selectedDetail: null,
    }
});

const { value: amount } = useField<number | null>('amount');
const { value: date_operation } = useField<string>('date_operation');
const { value: type_transaction } = useField<string>('type_transaction');
const { value: category_id } = useField<number | null>('category_id');
const { value: selectedDetail } = useField<number | string | null>('selectedDetail');

const typeOptions: SelectOption<string>[] = [
    { value: 'expense', label: 'Gasto' },
    { value: 'income', label: 'Ingreso' }
];

const categories = ref<ICategory[]>([]);
const details = ref<Record<string, unknown>[]>([]);

const categoryOptions = computed<SelectOption<number | null>[]>(() =>
    categories.value.map((category) => ({ value: category.id, label: category.name }))
);

const detailOptions = computed<SelectOption<number | string>[]>(() =>
    details.value.flatMap((detail) => {
        const value = typeof detail.id === 'number' ? detail.id : String(detail.id ?? '');
        const label = String(detail.name ?? detail.description ?? '');
        return value !== '' && label !== '' ? [{ value, label }] : [];
    })
);

const fetchCategories = async () => {
    const { data } = await CategoryRepository.all();
    categories.value = data;
};

const fetchDetails = async () => {
    const { data } = await DetailRepository.index({ per_page: 100 });
    details.value = data.data;
};

const onSubmit = handleSubmit(async (values) => {
    if (loading.value) return;
    loading.value = true;
    try {
        const payload: Record<string, unknown> = {
            amount: values.amount,
            date_operation: values.date_operation,
            type_transaction: values.type_transaction,
            category_id: values.category_id,
        };

        const detail = values.selectedDetail;
        if (detail !== null && detail !== undefined && detail !== '') {
            if (typeof detail === 'number') {
                payload.detail_id = detail;
                payload.detail_description = null;
            } else {
                payload.detail_id = null;
                payload.detail_description = detail;
            }
        }

        if (props.transaction) {
            await TransactionRepository.update(props.transaction.id, {
                ...payload,
                transaction_id: props.transaction.id
            } as ITransactionUpdateDTO);
            toast.success("Transacción actualizada exitosamente");
        } else {
            await TransactionRepository.store(payload);
            toast.success("Transacción creada exitosamente");
        }
        emit('saved');
        emit('close');
    /*
     * `isAxiosError` en vez de `error: any`. El 422 trae los errores de
     * validacion del backend y hay que leerlos de `response.data.errors`, pero
     * un `catch` tambien atrapa un `TypeError` del propio codigo — y ahi
     * `error.response` es `undefined` y el toast generico es lo correcto.
     * Tipar el catch como `any` hacia que las dos cosas se vieran iguales.
     */
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 422) {
            setErrors(error.response.data.errors);
        } else {
            toast.error("Error al procesar la transacción");
        }
    } finally {
        loading.value = false;
    }
});

watch(() => props.transaction, (newVal) => {
    if (newVal) {
        setValues({
            amount: newVal.amount,
            date_operation: newVal.date_operation ? newVal.date_operation.substr(0, 10) : new Date().toISOString().substr(0, 10),
            type_transaction: newVal.type_transaction,
            category_id: newVal.category_id,
            selectedDetail: newVal.detail_id ?? null,
        });
    } else {
        resetForm({
            values: {
                amount: null,
                date_operation: new Date().toISOString().substr(0, 10),
                type_transaction: 'expense',
                category_id: null,
                selectedDetail: null,
            }
        });
    }
}, { immediate: true });

onMounted(async () => {
    loadingData.value = true;
    try {
        await Promise.all([fetchCategories(), fetchDetails()]);

        if (props.transaction?.detail_id) {
            setValues({ selectedDetail: props.transaction.detail_id });
        }
    } catch (error) {
        console.error('Error in TransactionModal onMounted:', error);
    } finally {
        loadingData.value = false;
    }
});
</script>
