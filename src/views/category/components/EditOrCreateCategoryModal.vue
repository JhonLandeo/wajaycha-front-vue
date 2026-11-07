<template>
    <Modal @close="closeModal" :title="typeAction == 'edit' ? 'Editar categoria' : 'Crear categoria'" @ok="handleSave"
        :loading="loadingData">
        <template #body>
            <form class="mx-auto">
                <label for="category-name" class="block mb-2 text-sm font-medium text-gray-900 ">Nombre</label>
                <input id="category-name" v-model="name" type="text" class="form-input" :class="{ 'border-red-500': errors.name }"
                    placeholder="Comida" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.name">{{ errors.name }}</span>

                <label for="budget-amount" class="block mb-2 text-sm font-medium text-gray-900 mt-4">{{ budgetLabel
                }}</label>
                <input id="budget-amount" v-model="monthly_budget" type="number" class="form-input"
                    :class="{ 'border-red-500': errors.monthly_budget }" placeholder="100" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.monthly_budget">{{ errors.monthly_budget }}</span>

                <template v-if="type === 'expense'">
                    <label for="budget-period" class="block mb-2 text-sm font-medium text-gray-900 mt-4">Periodo del
                        presupuesto</label>
                    <BaseSelect v-model="budget_period" :options="budgetPeriodOptions" input-id="budget-period"
                        class="w-full" :invalid="Boolean(errors.budget_period)" aria-label="Periodo del presupuesto" />
                    <span class="text-xs text-red-500 mt-1" v-if="errors.budget_period">{{ errors.budget_period }}</span>
                    <p class="text-xs text-gray-500 mt-1">
                        Elige anual para gastos que no se repiten todos los meses: salud, seguros, mantenimiento,
                        matrículas. Se miden contra el año, no contra el mes.
                    </p>
                </template>

                <label for="pareto" class="block mb-2 text-sm font-medium text-gray-900 mt-4">Clasificacion
                    pareto</label>
                <BaseSelect v-model="pareto_classification_id" :options="paretoOptions" input-id="pareto"
                    class="w-full" :invalid="Boolean(errors.pareto_classification_id)"
                    placeholder="Seleccione una clasificación" aria-label="Clasificación Pareto" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.pareto_classification_id">{{
                    errors.pareto_classification_id }}</span>

                <label for="category-type" class="block mt-4 text-sm font-medium text-gray-900 ">Tipo</label>
                <BaseSelect v-model="type" :options="typeOptions" input-id="category-type" class="w-full"
                    :invalid="Boolean(errors.type)" aria-label="Tipo" />
                <span class="text-xs text-red-500 mt-1" v-if="errors.type">{{ errors.type }}</span>
            </form>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import axios from "axios";
import type { IParetoClassification } from "@/interfaces/IPareto";
import { computed, onMounted, ref, type Ref, watch } from "vue";
import Modal from "@/components/ModalDialog.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import CategoryRepository from "@/repositories/CategoryRepository";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import { useToast } from "vue-toastification";
import type { BudgetPeriod, ICategory, ICategoryStore } from "@/interfaces/ICategory";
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
const paretoClassification: Ref<IParetoClassification[]> = ref([]);

const schema = yup.object({
    name: yup.string().required('El nombre es obligatorio'),
    monthly_budget: yup.number().required('El presupuesto es obligatorio').min(1, 'Debe ser mayor a 0').typeError('Monto inválido'),
    budget_period: yup.string().oneOf(['monthly', 'yearly'], 'Periodo inválido').required('El periodo es obligatorio'),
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
    budget_period: BudgetPeriod;
    pareto_classification_id: number | null;
    type: string;
}

const { handleSubmit, errors, setErrors, setValues } = useForm<ICategoryForm>({
    validationSchema: schema,
    initialValues: {
        name: "",
        monthly_budget: 0,
        budget_period: "monthly",
        pareto_classification_id: null,
        type: "expense"
    }
});

const { value: name } = useField<string>('name');
const { value: monthly_budget } = useField<number>('monthly_budget');
const { value: budget_period } = useField<BudgetPeriod>('budget_period');
const { value: pareto_classification_id } = useField<number | null>('pareto_classification_id');
const { value: type } = useField<string>('type');

const budgetPeriodOptions: { value: BudgetPeriod; label: string }[] = [
    { value: 'monthly', label: 'Mensual' },
    { value: 'yearly', label: 'Anual' }
];

const typeOptions: { value: string; label: string }[] = [
    { value: 'income', label: 'Ingreso' },
    { value: 'expense', label: 'Gasto' }
];

const paretoOptions = computed(() =>
    paretoClassification.value.map((pareto) => ({ value: pareto.id, label: pareto.name }))
);

// El monto es el mismo campo en los dos casos, asi que la etiqueta es lo unico
// que separa S/ 1200 al mes de S/ 1200 al año. Sin esto el usuario carga un
// presupuesto anual creyendo que puso uno mensual.
const budgetLabel = computed(() =>
    budget_period.value === 'yearly' ? 'Presupuesto anual' : 'Presupuesto mensual'
);

// Un sobre anual solo tiene sentido en un gasto: el coach nunca evalua ingresos,
// asi que un 'yearly' que sobreviva a cambiar el tipo viaja al backend como un
// dato que nada lee y que reaparece al reabrir el modal.
watch(type, (newType) => {
    if (newType !== 'expense') {
        budget_period.value = 'monthly';
    }
});

const getCategoryById = async () => {
    try {
        const { data } = await CategoryRepository.show(props.categoryId);
        const category = data as ICategory;
        setValues({
            name: category.name,
            monthly_budget: category.monthly_budget,
            budget_period: category.budget_period ?? 'monthly',
            pareto_classification_id: category.pareto_classification_id,
            type: category.type
        });
    } catch {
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