<template>
  <div class="p-5">

    <div>
      <button class="btn-primary" @click="openModal('create')">
        Agregar
      </button>
    </div>
    <div>
      <Table :fields="fields" :fetch-data="getSubCategory">
        <template #cell(actions)="{ row }">
          <div class="flex gap-5">
            <button @click="openModal('edit', row)">
              <v-icon fill="orange" name="fa-edit" />
            </button>
            <button @click="deleteCategory(row.id)"><v-icon fill="red" name="fa-trash-alt" /></button>
          </div>
        </template>
      </Table>
      <Modal v-if="modal" @close="modal = false" :title="'Crear subcategoría'" @ok="createOrUpdateSubCategory">
        <template #body>
          <form class="mx-auto">
            <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Nombre</label>

            <input v-model="name" type="text" class="form-input" placeholder="Food" />
            <label for="category" class="block mb-2 text-sm font-medium text-gray-900 ">Categoria</label>
            <select v-model="category" class="form-input">
              <option v-for="category in paretoClassification" :key="category.id" :value="category.id">{{ category.name }}
              </option>
            </select>
          </form>
        </template>
      </Modal>
    </div>
  </div>
</template>
<script lang="ts" setup>
import Modal from "@/components/ModalDialog.vue";
import Table from "@/components/TablePaginate.vue";
import CategoryRepository from "@/repositories/CategoryRepository";
import { onMounted, ref, type ComponentPublicInstance, type Ref } from "vue";
import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";
import type { ISubcategory } from "./interfaces/ISubcategory";
import type TablePaginate from "@/components/TablePaginate.vue";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
const toast = useToast();
const modal = ref(false);
const name: Ref<string> = ref("");
const id: Ref<number> = ref(0);
const typeAction: Ref<string> = ref("");
const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

const fields = [
  {
    name: "Nombre",
    key: "name",
  },
  {
    name: "Acciones",
    key: "actions",
  },
];

const paginate = ref({});
const paretoClassification: Ref<ISubcategory[]> = ref([]);
const category: Ref<number> = ref(0);

const createOrUpdateSubCategory = async () => {
  if (typeAction.value == 'create') await CategoryRepository.store({ name: name.value, category_id: category.value });
  else await CategoryRepository.update(id.value, { name: name.value, category_id: category.value });
  toast.success("Subcategoría creada", {
    timeout: 2000
  });
  modal.value = false;
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
};

const getSubCategory = async (ctx = { per_page: 10, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page
  }
  const { data } = await CategoryRepository.index(params);
  paginate.value = data;
  return data;
};

const deleteCategory = async (id: number) => {
  const response = await Swal.fire({
    title: "Estas seguro?",
    text: "¡No podrás revertir esto!",
    icon: "warning",
    showCancelButton: true,
  })
  if (response.isConfirmed) {

    await CategoryRepository.delete(id);
    toast.success("Subcategoría eliminada", {
      timeout: 2000
    });
  }
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
}

const openModal = (type: string, data?: { id: number, name: string, category_id: number }) => {
  modal.value = true;
  typeAction.value = type;
  if (type === 'create') {
    name.value = '';
    id.value = 0;
  } else if (data) {
    name.value = data.name;
    category.value = data.category_id;
    id.value = data.id;
  }
}

const getParetoClassification = async () => {
  const { data } = await ParetoClassificationRepository.index();
  paretoClassification.value = data.data;
}


onMounted(() => {
  getSubCategory();
  getParetoClassification();
});
</script>