<template>
    <Modal @close="closeModal" :title="typeAction == 'edit' ? 'Editar categoria' : 'Crear categoria'" @ok="handleSave"
        :loading="loadingData">
        <template #body>
            <form class="mx-auto">
                <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Nombre</label>
                <input v-model="name" type="text" class="form-input" :class="{ 'border-red-500': errors.name }"
                    placeholder="Comida" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.name">{{ errors.name }}</span>

                <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 mt-4">Presupuesto
                    mensual</label>
                <input v-model="monthly_budget" type="number" class="form-input"
                    :class="{ 'border-red-500': errors.monthly_budget }" placeholder="100" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.monthly_budget">{{ errors.monthly_budget }}</span>

                <label for="pareto" class="block mb-2 text-sm font-medium text-gray-900 mt-4">Clasificacion
                    pareto</label>
                <select v-model="pareto_classification_id" class="form-input"
                    :class="{ 'border-red-500': errors.pareto_classification_id }">
                    <option v-for="pareto in paretoClassification" :key="pareto.id" :value="pareto.id">{{ pareto.name
                        }}
                    </option>
                </select>
                <span class="text-xs text-red-500 mt-1" v-if="errors.pareto_classification_id">{{
                    errors.pareto_classification_id }}</span>

                <label class="block mt-4 text-sm font-medium text-gray-900 ">Tipo</label>
                <select v-model="type" class="form-input" :class="{ 'border-red-500': errors.type }">
                    <option value="income">Ingreso</option>
                    <option value="expense">Gasto</option>
                </select>
                <span class="text-xs text-red-500 mt-1" v-if="errors.type">{{ errors.type }}</span>
            </form>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import { onMounted, ref, type Ref, watch } from "vue";
import Modal from "@/components/ModalDialog.vue";
import CategoryRepository from "@/repositories/CategoryRepository";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import { useToast } from "vue-toastification";
import type { ICategory } from "../interfaces/ICategory";
import type { ICategoryStore } from "@/repositories/interfaces/ICategory";
import { useForm, useField } from 'vee-validate';
import * as yup from 'yup';

const props = defineProps<{
    categoryId: number;
    typeAction: string;
}>();

const emit = defineEmits<{
    (e: "update:modal", value: boolean): void;
    (e: "saved"): void;
}>();

const toast = useToast();
const loadingData = ref(false);
const paretoClassification: Ref<any[]> = ref([]);

const schema = yup.object({
    name: yup.string().required('El nombre es obligatorio'),
    monthly_budget: yup.number().required('El presupuesto es obligatorio').min(1, 'Debe ser mayor a 0').typeError('Monto inválido'),
    pareto_classification_id: yup.number()
        .when('type', {
            is: 'expense',
            then: (schema) => schema.required('La clasificación es obligatoria').typeError('Seleccione una clasificación'),
            otherwise: (schema) => schema.nullable().notRequired()
        }),
    type: yup.string().required('El tipo es obligatorio'),
});

interface ICategoryForm {
    name: string;
    monthly_budget: number;
    pareto_classification_id: number | null;
    type: string;
}

const { handleSubmit, errors, setErrors, setValues, resetForm } = useForm<ICategoryForm>({
    validationSchema: schema,
    initialValues: {
        name: "",
        monthly_budget: 0,
        pareto_classification_id: null,
        type: "expense"
    }
});

const { value: name } = useField<string>('name');
const { value: monthly_budget } = useField<number>('monthly_budget');
const { value: pareto_classification_id } = useField<number | null>('pareto_classification_id');
const { value: type } = useField<string>('type');

const getCategoryById = async () => {
    try {
        const { data } = await CategoryRepository.show(props.categoryId);
        const category = data as ICategory;
        setValues({
            name: category.name,
            monthly_budget: category.monthly_budget,
            pareto_classification_id: category.pareto_classification_id,
            type: category.type
        });
    } catch (error) {
        toast.error("Error al obtener los datos de la categoria");
    }
};

const getParetoClassification = async () => {
    const { data } = await ParetoClassificationRepository.all();
    paretoClassification.value = data;
}

const onSubmit = handleSubmit(async (values) => {
    try {
        const payload = values as unknown as ICategoryStore;
        if (props.typeAction == 'create') {
            await CategoryRepository.store(payload);
        }
        else {
            await CategoryRepository.update(props.categoryId, payload);
        }
        toast.success(props.typeAction == 'create' ? "Registro creado exitosamente" : "Registro actualizado exitosamente");
        emit("saved");
        emit("update:modal", false);
    } catch (error: any) {
        if (error.response?.status === 422) {
            setErrors(error.response.data.errors);
        } else {
            toast.error("Error al guardar los datos de la categoria");
        }
    }
});

const handleSave = async () => {
    await onSubmit();
};

const closeModal = () => {
    emit("update:modal", false);
};

onMounted(async () => {
    loadingData.value = true;
    try {
        await getParetoClassification();
        if (props.typeAction == 'edit') {
            await getCategoryById();
        }
    } finally {
        loadingData.value = false;
    }
});
</script>