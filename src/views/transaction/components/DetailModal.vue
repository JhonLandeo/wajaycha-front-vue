<template>
    <Modal :size="'lg'" title="Transacciones frecuentes" :loading="loadingData">
        <template #body>
            <div>
                <Table ref="tableRef" :fields="fields" :fetch-data="myProvider">
                    <template #cell(category_frequency)="{ row }">
                        <v-select class="w-full" :options="optionsCategory" label="name"
                            :reduce="(option: ICategory) => option.id" v-model="row.category_id"
                            @update:modelValue="(value: number) => updateCategory(row.id, value)" />
                    </template>

                </Table>
            </div>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import Modal from "@/components/ModalDialog.vue";
import Table from "@/components/TablePaginate.vue";
import type { IPaginate } from "@/interfaces/IPaginate";
import DetailRepository from "@/repositories/DetailRepository";
import { useAuthStore } from "@/stores/auth";
import type { ICategory } from "@/views/category/interfaces/ICategory";
import { storeToRefs } from "pinia";
import { onMounted, ref, type Ref } from "vue";
import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";
import CategoryRepository from "@/repositories/CategoryRepository";
const toast = useToast();
const loadingData = ref(false);

const fields = [
    {
        name: "Nombre",
        key: "name",
    },
    {
        name: "Fecha de creación",
        key: "created_at",
    },
    {
        name: "Categoría mas usada",
        key: "category_name"
    },
    {
        name: "Categoría frecuente",
        key: "category_frequency"
    },
]
const optionsCategory: Ref<ICategory[]> = ref([])
const tableRef = ref<InstanceType<typeof Table> | null>(null);
const store = useAuthStore()
const { auth } = storeToRefs(store)
const userId = auth.value.user.id
const paginate: Ref<IPaginate> = ref({} as IPaginate);
const myProvider = async (ctx = { per_page: 10, page: 1 }) => {
    const params = {
        per_page: ctx.per_page,
        page: ctx.page,
        user_id: userId
    }
    const { data } = await DetailRepository.index(params);
    paginate.value = data;
    return data;
};
const updateCategory = async (id: number, category_id: number) => {
    const question = await Swal.fire({
        title: "Estas seguro de actualizar este detalle?",
        text: "¡No podrás revertir esto!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: 'Si',
    })
    if (question.dismiss === Swal.DismissReason.cancel) return;

    const params = {
        category_id
    }
    await DetailRepository.update(id, params);
    toast.success("Detalle actualizado exitosamente", {
        timeout: 2000
    });
    if (tableRef.value) {
        tableRef.value.refresh();
    }
}
const getCategory = async (ctx = { per_page: 50, page: 1 }) => {
    const params = {
        per_page: ctx.per_page,
        page: ctx.page
    }
    const { data } = await CategoryRepository.index(params);
    optionsCategory.value = data.data;
};

onMounted(async () => {
    loadingData.value = true;
    try {
        await getCategory();
    } finally {
        loadingData.value = false;
    }
});
</script>