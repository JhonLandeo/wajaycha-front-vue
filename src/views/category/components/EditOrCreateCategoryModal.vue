<template>
    <Modal @close="closeModal" :title="typeAction == 'edit' ? 'Editar categoria' : 'Crear categoria'"
        @ok="createOrUpdateCategory" :loading="loadingData">
        <template #body>
            <form class="mx-auto">
                <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Nombre</label>
                <input v-model="categoryData.name" type="text" class="form-input" placeholder="Comida" />

                <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Presupuesto
                    mensual</label>
                <input v-model="categoryData.monthly_budget" type="number" class="form-input" placeholder="100" />
                <label for="pareto" class="block mb-2 text-sm font-medium text-gray-900 ">Clasificacion pareto</label>
                <select v-model="categoryData.pareto_classification_id" class="form-input">
                    <option v-for="pareto in paretoClassification" :key="pareto.id" :value="pareto.id">{{ pareto.name
                    }}
                    </option>
                </select>
                <label class="block mt-4 text-sm font-medium text-gray-900 ">Tipo</label>
                <select v-model="categoryData.type" class="form-input">
                    <option value="income">Ingreso</option>
                    <option value="expense">Gasto</option>
                </select>
            </form>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import Modal from "@/components/ModalDialog.vue";
import { onMounted, ref, type Ref } from "vue";
import CategoryRepository from "@/repositories/CategoryRepository";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import { useToast } from "vue-toastification";
import type { ICategory } from "../interfaces/ICategory";

const loadingData = ref(false);

const props = defineProps<{
    categoryId: number;
    typeAction: string;
}>();

const toast = useToast();
const paretoClassification: Ref<ICategory[]> = ref([]);
const categoryData: Ref<ICategory> = ref({
    id: 0,
    name: "",
    monthly_budget: 0,
    pareto_classification_id: 0,
    categorization_rules_count: 0,
    type: "expense"
});

const emit = defineEmits<{
    (e: "update:modal", value: boolean): void;
    (e: "saved"): void;
}>();

const getCategoryById = async () => {
    try {
        const { data } = await CategoryRepository.show(props.categoryId);
        categoryData.value = data as ICategory;
    } catch (error) {
        toast.error("Error al obtener los datos de la categoria", {
            timeout: 2000
        });
    }
};


const getParetoClassification = async () => {
    const { data } = await ParetoClassificationRepository.index();
    paretoClassification.value = data.data;
}

const createOrUpdateCategory = async () => {
    try {
        if (props.typeAction == 'create') {
            await CategoryRepository.store({ name: categoryData.value.name, pareto_classification_id: categoryData.value.pareto_classification_id, monthly_budget: categoryData.value.monthly_budget, type: categoryData.value.type });
        }
        else {
            await CategoryRepository.update(props.categoryId, { name: categoryData.value.name, pareto_classification_id: categoryData.value.pareto_classification_id, monthly_budget: categoryData.value.monthly_budget, type: categoryData.value.type });
        }
        toast.success(props.typeAction == 'create' ? "Registro creado exitosamente" : "Registro actualizado exitosamente", {
            timeout: 2000
        });
        emit("saved");
        emit("update:modal", false);
    } catch (error) {
        toast.error("Error al guardar los datos de la categoria", {
            timeout: 2000
        });
    }

};

const closeModal = () => {
    emit("update:modal", false);
};

onMounted(async () => {
    loadingData.value = true;
    try {
        const promises = [getParetoClassification()];
        if (props.typeAction == 'edit') {
            promises.push(getCategoryById());
        }
        await Promise.all(promises);
    } finally {
        loadingData.value = false;
    }
});
</script>