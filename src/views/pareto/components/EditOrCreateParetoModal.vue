<template>
    <Modal @close="closeModal"
        :title="typeAction == 'edit' ? 'Editar clasificacion de pareto' : 'Crear clasificacion de pareto'"
        @ok="handleSave" :loading="loadingData">
        <template #body>
            <form class="mx-auto space-y-4">
                <Field label="Nombre" :error="errors.name">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            v-model="name" type="text" class="form-input" placeholder="Fijo" />
                    </template>
                </Field>

                <Field label="Porcentaje" :error="errors.percentage">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            v-model="percentage" type="number" class="form-input" placeholder="20" />
                    </template>
                </Field>
            </form>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import axios from "axios";
import Modal from "@/components/ModalDialog.vue";
import Field from "@/components/Field.vue";
import { onMounted, ref } from "vue";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import { useToast } from "vue-toastification";
import type { IPareto } from "@/interfaces/IPareto";
import { useForm, useField } from 'vee-validate';
import * as yup from 'yup';

const props = defineProps<{
    paretoId: number;
    typeAction: string;
}>();

const toast = useToast();
const loadingData = ref(false);

const emit = defineEmits<{
    (e: "update:modal", value: boolean): void;
    (e: "saved"): void;
}>();

const schema = yup.object({
    name: yup.string().required('El nombre es obligatorio'),
    percentage: yup.number()
        .required('El porcentaje es obligatorio')
        .min(0, 'Debe ser mayor o igual a 0')
        .max(100, 'Debe ser menor o igual a 100')
        .typeError('El porcentaje debe ser un número'),
});

const { handleSubmit, errors, setErrors, setValues } = useForm({
    validationSchema: schema,
    initialValues: {
        name: "",
        percentage: 0,
    }
});

const { value: name } = useField<string>('name');
const { value: percentage } = useField<number>('percentage');

const getParetoById = async () => {
    try {
        const { data } = await ParetoClassificationRepository.show(props.paretoId);
        const pareto = data as IPareto;
        setValues({
            name: pareto.name,
            percentage: pareto.percentage,
        });
    } catch {
        toast.error("Error al obtener los datos de la categoria", {
            timeout: 2000
        });
    }
};

const onSubmit = handleSubmit(async (values) => {
    try {
        if (props.typeAction == 'create') {
            await ParetoClassificationRepository.store(values);
        }
        else {
            await ParetoClassificationRepository.update(props.paretoId, values);
        }
        toast.success(props.typeAction == 'create' ? "Registro creado exitosamente" : "Registro actualizado exitosamente", {
            timeout: 2000
        });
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
            toast.error("Error al guardar los datos de la categoria", {
                timeout: 2000
            });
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
        if (props.typeAction == 'edit') {
            await getParetoById();
        }
    } finally {
        loadingData.value = false;
    }
});
</script>