<template>
  <div class="p-5">

    <div>
      <button class="btn-primary" @click="openModal('create')">
        Agregar
      </button>
    </div>
    <div>
      <Table :fields="fields" :fetch-data="getCategory" ref="tableRef">
        <template #cell(name)="{ row }">
          <span>{{ row.name }}</span>
          <v-icon v-if="row.pareto_classification.name == 'Ahorro'" fill="green" name="md-savings-outlined" />
          <v-icon v-if="row.pareto_classification.name == 'Variables'" fill="green" name="bi-coin" />
          <v-icon v-if="row.pareto_classification.name == 'Fijos'" fill="green" name="gi-take-my-money" />
        </template>
        <template #cell(monthly_budget)="{ row }">
          <span class="text-center">{{ row.monthly_budget | currency }}</span>
        </template>
        <template #cell(actions)="{ row }">
          <div class="flex gap-5">
            <button @click="openModal('edit', row)">
              <v-icon fill="orange" name="fa-edit" />
            </button>
            <button @click="deleteCategory(row.id)"><v-icon fill="red" name="fa-trash-alt" /></button>
          </div>
        </template>
      </Table>
      <Modal v-if="modal" @close="modal = false" :title="'Crear categoria'" @ok="createOrUpdateCategory">
        <template #body>
          <form class="mx-auto">
            <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Nombre</label>
            <input v-model="name" type="text" class="form-input" placeholder="Food" />

            <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Presupuesto
              mensual</label>
            <input v-model="budget" type="number" class="form-input" placeholder="100" />

            <label for="pareto" class="block mb-2 text-sm font-medium text-gray-900 ">Clasificacion pareto</label>
            <select v-model="pareto" class="form-input">
              <option v-for="pareto in paretoClassification" :key="pareto.id" :value="pareto.id">{{ pareto.name
              }}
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
import type { ICategory } from "./interfaces/ICategory";
import type TablePaginate from "@/components/TablePaginate.vue";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
const toast = useToast();
const modal = ref(false);
const name: Ref<string> = ref("");
const budget: Ref<number> = ref(0);
const id: Ref<number> = ref(0);
const typeAction: Ref<string> = ref("");
const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

const fields = [
  {
    name: "Nombre",
    key: "name",
  },
  {
    name: "Presupuesto mensual",
    key: "monthly_budget",
  },
  {
    name: "Acciones",
    key: "actions",
  },
];

const paginate = ref({});
const paretoClassification: Ref<ICategory[]> = ref([]);
const pareto: Ref<number> = ref(0);

const createOrUpdateCategory = async () => {
  if (typeAction.value == 'create') await CategoryRepository.store({ name: name.value, pareto_classification_id: pareto.value, monthly_budget: budget.value });
  else await CategoryRepository.update(id.value, { name: name.value, pareto_classification_id: pareto.value, monthly_budget: budget.value });
  toast.success("Registro creado exitosamente", {
    timeout: 2000
  });
  modal.value = false;
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
};

const getCategory = async (ctx = { per_page: 10, page: 1 }) => {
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
    toast.success("Registro eliminado exitosamente", {
      timeout: 2000
    });
  }
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
}

const openModal = (type: string, data?: { id: number, name: string, pareto_classification_id: number }) => {
  modal.value = true;
  typeAction.value = type;
  if (type === 'create') {
    name.value = '';
    id.value = 0;
  } else if (data) {
    name.value = data.name;
    pareto.value = data.pareto_classification_id;
    id.value = data.id;
  }
}

const getParetoClassification = async () => {
  const { data } = await ParetoClassificationRepository.index();
  paretoClassification.value = data.data;
}


onMounted(() => {
  getCategory();
  getParetoClassification();
});
</script>