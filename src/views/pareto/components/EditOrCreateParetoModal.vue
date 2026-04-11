<template>
    <Modal @close="closeModal"
        :title="typeAction == 'edit' ? 'Editar clasificacion de pareto' : 'Crear clasificacion de pareto'"
        @ok="createOrUpdatePareto" :loading="loadingData">
        <template #body>
            <form class="mx-auto">
                <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Nombre</label>

                <input v-model="paretoData.name" type="text" class="form-input" placeholder="Fijo" />

                <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Porcentaje</label>

                <input v-model="paretoData.percentage" type="number" class="form-input" placeholder="20" />
            </form>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import Modal from "@/components/ModalDialog.vue";
import { onMounted, ref, type Ref } from "vue";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import { useToast } from "vue-toastification";
import type { IPareto } from "@/views/pareto/interfaces/IPareto";


const props = defineProps<{
    paretoId: number;
    typeAction: string;
}>();

const toast = useToast();
const loadingData = ref(false);

const paretoData: Ref<IPareto> = ref({
    id: 0,
    name: "",
    percentage: 0,
});

const emit = defineEmits<{
    (e: "update:modal", value: boolean): void;
    (e: "saved"): void;
}>();

const getParetoById = async () => {
    try {
        const { data } = await ParetoClassificationRepository.show(props.paretoId);
        paretoData.value = data as IPareto;
    } catch (error) {
        toast.error("Error al obtener los datos de la categoria", {
            timeout: 2000
        });
    }
};

const createOrUpdatePareto = async () => {
    try {
        if (props.typeAction == 'create') {
            await ParetoClassificationRepository.store({ name: paretoData.value.name, percentage: paretoData.value.percentage });
        }
        else {
            await ParetoClassificationRepository.update(props.paretoId, { name: paretoData.value.name, percentage: paretoData.value.percentage });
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
        if (props.typeAction == 'edit') {
            await getParetoById();
        }
    } finally {
        loadingData.value = false;
    }
});
</script>