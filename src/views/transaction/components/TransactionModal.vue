<template>
    <Modal :size="'md'" :title="transaction ? 'Editar Transacción' : 'Nueva Transacción'" @ok="submit"
        :loading="loadingData" @close="emit('close')">
        <template #body>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Monto</label>
                <input v-model="form.amount" type="number" step="0.01" class="form-input w-full" required />
            </div>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Fecha</label>
                <input v-model="form.date_operation" type="date" class="form-input w-full" required />
            </div>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Tipo</label>
                <select v-model="form.type_transaction" class="form-input w-full" required>
                    <option value="expense">Gasto</option>
                    <option value="income">Ingreso</option>
                </select>
            </div>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Categoría</label>
                <v-select v-model="form.category_id" :options="categories" label="name"
                    :reduce="(option: ICategory) => option.id" class="w-full" />
            </div>
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-700">Detalle</label>
                <v-select v-model="selectedDetail" :options="details" label="name" taggable class="w-full" />
            </div>
        </template>
    </Modal>
</template>

<script lang="ts" setup>
import { reactive, ref, onMounted, watch } from 'vue';
import Modal from "@/components/ModalDialog.vue";
import type { ICategory } from "@/views/category/interfaces/ICategory";
import TransactionRepository from "@/repositories/TransactionRepository";
import CategoryRepository from "@/repositories/CategoryRepository";
import DetailRepository from "@/repositories/DetailRepository";
import { useToast } from "vue-toastification";

const props = defineProps<{
    transaction?: any
}>();

const emit = defineEmits(['close', 'saved']);
const toast = useToast();
const loading = ref(false);
const loadingData = ref(false);

const form = reactive({
    amount: null as number | null,
    date_operation: new Date().toISOString().substr(0, 10),
    type_transaction: 'expense',
    category_id: null as number | null,
    detail_id: null as number | null,
    detail_description: null as string | null,
    is_frequent: false,
});

const selectedDetail = ref<any>(null);
const categories = ref<ICategory[]>([]);
const details = ref<any[]>([]);

const fetchCategories = async () => {
    const { data } = await CategoryRepository.all();
    categories.value = data;
};

const fetchDetails = async () => {
    const { data } = await DetailRepository.index({ per_page: 100 });
    details.value = data.data;
};

watch(() => selectedDetail.value, (newVal: any) => {
    if (newVal) {
        if (newVal.id) {
            form.detail_id = newVal.id;
            form.detail_description = null;
        } else {
            const description = typeof newVal === 'string' ? newVal : (newVal.name || newVal.description);
            form.detail_id = null;
            form.detail_description = description;
        }
    } else {
        form.detail_id = null;
        form.detail_description = null;
    }
}, { deep: true });

const submit = async () => {
    if (loading.value) return;
    loading.value = true;
    try {
        if (props.transaction) {
            await TransactionRepository.update(props.transaction.id, {
                ...form,
                transaction_id: props.transaction.id
            });
            toast.success("Transacción actualizada exitosamente");
        } else {
            await TransactionRepository.store(form);
            toast.success("Transacción creada exitosamente");
        }
        emit('saved');
        emit('close');
    } catch (error) {
        toast.error("Error al procesar la transacción");
    } finally {
        loading.value = false;
    }
};

watch(() => props.transaction, (newVal) => {
    if (newVal) {
        form.amount = newVal.amount;
        form.date_operation = newVal.date_operation ? newVal.date_operation.substr(0, 10) : new Date().toISOString().substr(0, 10);
        form.type_transaction = newVal.type_transaction;
        form.category_id = newVal.category_id;
        form.detail_id = newVal.detail_id;

        // Find selected detail
        if (newVal.detail_id) {
            const detailDescription = newVal.detail?.description || newVal.detail?.name || newVal.detail_name || newVal.name;
            selectedDetail.value = details.value.find(d => d.id === newVal.detail_id) || { id: newVal.detail_id, name: detailDescription };
        }
    } else {
        // Reset form for "New" mode
        form.amount = null;
        form.date_operation = new Date().toISOString().substr(0, 10);
        form.type_transaction = 'expense';
        form.category_id = null;
        form.detail_id = null;
        form.detail_description = null;
        form.is_frequent = false;
        selectedDetail.value = null;
    }
}, { immediate: true });

onMounted(async () => {
    loadingData.value = true;
    try {
        await Promise.all([fetchCategories(), fetchDetails()]);

        // Re-run the initialization logic after details are loaded
        if (props.transaction && props.transaction.detail_id) {
            const detailDescription = props.transaction.detail?.description || props.transaction.detail?.name || props.transaction.detail_name || props.transaction.name;
            selectedDetail.value = details.value.find(d => d.id === props.transaction.detail_id) || { id: props.transaction.detail_id, name: detailDescription };
        }
    } catch (error) {
        console.error('Error in TransactionModal onMounted:', error);
    } finally {
        loadingData.value = false;
    }
});
</script>
