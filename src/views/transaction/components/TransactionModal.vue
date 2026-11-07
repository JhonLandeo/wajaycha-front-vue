<template>
    <Modal :size="'md'" :title="transaction ? 'Editar Movimiento' : 'Nuevo Movimiento'" @ok="onSubmit"
        :loading="loadingData" @close="emit('close')">
        <template #body>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Monto</label>
                <input v-model="amount" type="number" step="0.01" class="form-input w-full"
                    :class="{ 'border-red-500': errors.amount }" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.amount">{{ errors.amount }}</span>
            </div>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Fecha</label>
                <input v-model="date_operation" type="date" class="form-input w-full"
                    :class="{ 'border-red-500': errors.date_operation }" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.date_operation">{{ errors.date_operation }}</span>
            </div>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Tipo</label>
                <BaseSelect v-model="type_transaction" :options="typeOptions" class="w-full"
                    :invalid="Boolean(errors.type_transaction)" aria-label="Tipo" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.type_transaction">{{ errors.type_transaction
                    }}</span>
            </div>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Categoría</label>
                <v-select v-model="category_id" :options="categories" label="name"
                    :reduce="(option: ICategory) => option.id" :filter-by="filterOptionByName" class="w-full"
                    :class="{ 'border-red-500 border rounded-lg': errors.category_id }" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.category_id">{{ errors.category_id }}</span>
            </div>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Detalle</label>
                <v-select v-model="selectedDetail" :options="details" label="name" taggable
                    :filter-by="filterOptionByName" class="w-full"
                    :class="{ 'border-red-500 border rounded-lg': errors.selectedDetail }" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.selectedDetail">{{ errors.selectedDetail }}</span>
            </div>
        </template>
    </Modal>
</template>

<script lang="ts" setup>
import axios from "axios";
import { ref, onMounted, watch } from 'vue';
import Modal from "@/components/ModalDialog.vue";
import BaseSelect from "@/components/BaseSelect.vue";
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

const emit = defineEmits(['close', 'saved']);
const toast = useToast();
const loading = ref(false);
const loadingData = ref(false);

const schema = yup.object({
    amount: yup.number().required('El monto es obligatorio').positive('El monto debe ser positivo').typeError('Monto inválido'),
    date_operation: yup.string().required('La fecha es obligatoria'),
    type_transaction: yup.string().required('El tipo es obligatorio'),
    category_id: yup.number().nullable().required('La categoría es obligatoria'),
    selectedDetail: yup.mixed().required('El detalle es obligatorio'),
});

interface ITransactionForm {
    amount: number | null;
    date_operation: string;
    type_transaction: string;
    category_id: number | null;
    selectedDetail: Record<string, unknown> | string | null;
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
const { value: selectedDetail } = useField<Record<string, unknown> | string | null>('selectedDetail');

const typeOptions = [
    { value: 'expense', label: 'Gasto' },
    { value: 'income', label: 'Ingreso' }
];

const categories = ref<ICategory[]>([]);
const details = ref<Record<string, unknown>[]>([]);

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

        if (values.selectedDetail) {
            if (typeof values.selectedDetail !== 'string' && values.selectedDetail.id) {
                payload.detail_id = values.selectedDetail.id;
                payload.detail_description = null;
            } else {
                const description = typeof values.selectedDetail === 'string'
                    ? values.selectedDetail
                    : (values.selectedDetail.name || values.selectedDetail.description);
                payload.detail_id = null;
                payload.detail_description = description;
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
        });

        // Find selected detail
        if (newVal.detail_id) {
            const detailDescription = newVal.detail?.description || newVal.detail?.name || newVal.detail_name || newVal.name;
            const detailObj = details.value.find(d => d.id === newVal.detail_id) || { id: newVal.detail_id, name: detailDescription };
            setValues({ selectedDetail: detailObj });
        }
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

        // Re-run the initialization logic after details are loaded
        if (props.transaction && props.transaction.detail_id) {
            const detailDescription = props.transaction.detail?.description || props.transaction.detail?.name || props.transaction.name;
            const detailObj = details.value.find(d => d.id === props.transaction?.detail_id) || { id: props.transaction?.detail_id, name: detailDescription };
            setValues({ selectedDetail: detailObj });
        }
    } catch (error) {
        console.error('Error in TransactionModal onMounted:', error);
    } finally {
        loadingData.value = false;
    }
});
</script>
