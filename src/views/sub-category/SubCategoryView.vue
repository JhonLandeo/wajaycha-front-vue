<template>
  <div class="container p-5">

    <div>
      <button class="rounded border border-blue-500 px-5 py-1 mb-5 hover:bg-blue-500 hover:text-white"
        @click="openModal('create')">
        Add
      </button>
    </div>
    <div>
      <Table :fields="fields" :paginate="paginate" @change-paginate="getSubCategory">
        <template #cell(actions)="{ row }">
          <div class="flex gap-5">
            <button @click="openModal('edit', row)">
              <v-icon fill="orange" name="fa-edit" />
            </button>
            <button @click="deleteCategory(row.id)"><v-icon fill="red" name="fa-trash-alt" /></button>
          </div>
        </template>
      </Table>
      <Modal v-if="modal" @close="modal = false" :title="'Create category'" @ok="createOrUpdateSubCategory">
        <template #body>
          <form class="mx-auto">
            <label for="email-address-icon"
              class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Name</label>

            <input v-model="name" type="text"
              class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Food" />
            <label for="category" class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Category</label>
            <select v-model="category"
              class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500">
              <option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}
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
import SubCategoryRepository from "@/repositories/SubCategoryRepository";
import CategoryRepository from "@/repositories/CategoryRepository";
import { onMounted, ref, type Ref } from "vue";
import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";
import type { ISubcategory } from "./interfaces/ISubcategory";
const toast = useToast();
const modal = ref(false);
const name: Ref<string> = ref("");
const id: Ref<number> = ref(0);
const typeAction: Ref<string> = ref("");

const fields = [
  {
    name: "ID",
    key: "id",
  },
  {
    name: "Name",
    key: "name",
  },
  {
    name: "Created at",
    key: "created_at",
  },
  {
    name: "Updated at",
    key: "updated_at",
  },
  {
    name: "Actions",
    key: "actions",
  },
];

const paginate = ref({});
const categories: Ref<ISubcategory[]> = ref([]);
const category: Ref<number> = ref(0);

const createOrUpdateSubCategory = async () => {
  if (typeAction.value == 'create') await SubCategoryRepository.store({ name: name.value, category_id: category.value });
  else await SubCategoryRepository.update(id.value, { name: name.value, });
  toast.success("Sub category created", {
    timeout: 2000
  });
  modal.value = false;
  getSubCategory();
};

const getSubCategory = async (ctx = { per_page: 10, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page
  }
  const { data } = await SubCategoryRepository.index(params);
  paginate.value = data;
};

const deleteCategory = async (id: number) => {
  const response = await Swal.fire({
    title: "Are you sure?",
    text: "You won't be able to revert this!",
    icon: "warning",
    showCancelButton: true,
  })
  if (response.isConfirmed) {

    await SubCategoryRepository.delete(id);
    toast.success("Sub category deleted", {
      timeout: 2000
    });
  }
  getSubCategory();
}

const openModal = (type: string, data?: { id: number, name: string }) => {
  modal.value = true;
  typeAction.value = type;
  if (type === 'create') {
    name.value = '';
    id.value = 0;
  } else if (data) {
    name.value = data.name;
    id.value = data.id;
  }
}

const getCategory = async () => {
  const { data } = await CategoryRepository.index();
  console.log(data);
  categories.value = data.data;
}


onMounted(() => {
  getSubCategory();
  getCategory();
});
</script>