<template>
    <Modal :size="'lg'" title="Transacciones frecuentes">
        <template #body>
            <div>
                <Table ref="tableRef" :fields="fields" :fetch-data="myProvider">
                    <template #cell(category_frequency)="{ row }">
                        <v-select class="w-full" :options="optionsSubcategory" label="name"
                            :reduce="(option: ISubcategory) => option.id" v-model="row.sub_category_id"
                            @update:modelValue="(value: number) => updateSubCategory(row.id, value)" />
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
import type { ISubcategory } from "@/views/sub-category/interfaces/ISubcategory";
import { storeToRefs } from "pinia";
import { onMounted, ref, type Ref } from "vue";
import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";
import SubCategoryRepository from "@/repositories/SubCategoryRepository";
const toast = useToast();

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
        name: "Subcategoría mas usada",
        key: "category_name"
    },
    {
        name: "Subcategoría frecuente",
        key: "category_frequency"
    },
]
const optionsSubcategory: Ref<ISubcategory[]> = ref([])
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
const updateSubCategory = async (id: number, sub_category_id: number) => {
    const question = await Swal.fire({
        title: "Estas seguro de actualizar este detalle?",
        text: "You won't be able to revert this!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: 'Si',
    })
    if (question.dismiss === Swal.DismissReason.cancel) return;

    const params = {
        sub_category_id
    }
    await DetailRepository.update(id, params);
    toast.success("Detalle actualizado exitosamente", {
        timeout: 2000
    });
    if (tableRef.value) {
        tableRef.value.refresh();
    }
}
const getSubCategory = async (ctx = { per_page: 50, page: 1 }) => {
    const params = {
        per_page: ctx.per_page,
        page: ctx.page
    }
    const { data } = await SubCategoryRepository.index(params);
    optionsSubcategory.value = data.data;
};

onMounted(() => {
    getSubCategory();
});
</script>