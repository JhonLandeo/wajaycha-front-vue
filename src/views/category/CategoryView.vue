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
          <span class="text-center">S/. {{ row.monthly_budget }}</span>
        </template>
        <template #cell(monthly_spent)="{ row }">
          <span class="text-center">S/. {{ row.monthly_budget }}</span>
        </template>
        <template #cell(available)="{ row }">
          <span class="text-center">S/. {{ row.monthly_budget }}</span>
        </template>
        <template #cell(status)="{ row }">
          <div class="w-full bg-gray-200 rounded-full dark:bg-gray-700">
            <div class="bg-blue-600 text-xs font-medium text-blue-100 text-center p-0.5 leading-none rounded-full"
              style="width: 45%"> 45%</div>
          </div>
       </template>
        <template #cell(categorization_rules_count)="{ row }" class="text-center">
          <span
            class="bg-orange-100 text-orange-800 text-xs font-medium me-2 px-1.5 py-0.5 rounded-full border border-orange-400 cursor-pointer">
            {{ row.categorization_rules_count }}
          </span>

        </template>
        <template #cell(actions)="{ row }">
          <div class="flex gap-5">
            <button @click="openRuleModal(row.id)" v-tooltip="'Reglas de categorizacion'">
              <v-icon fill="gray" name="md-settings-outlined" />
            </button>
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
      <Modal v-if="ruleModal" @close="ruleModal = false" :title="'Reglas'">
        <template #body>


          <div class="border-b border-gray-200">
            <ul class="flex flex-wrap -mb-px text-sm font-medium text-center text-gray-500 dark:text-gray-400">
              <li class="me-2">
                <button @click.prevent="changeTab('assigned')"
                  class="inline-flex items-center justify-center p-4  border-2 border-gray rounded-t-lg"
                  :class="{ ' text-black bg-green-500': currentTab == 'assigned' }" aria-current="page">
                  <v-icon fill="warning" name="md-rule-round" />Reglas asignadas
                </button>
              </li>
              <li class="me-2">
                <button @click.prevent="changeTab('suggestion')"
                  class="inline-flex items-center justify-center p-4 border-2 border-gray rounded-t-lg"
                  :class="{ ' text-black bg-green-500': currentTab == 'suggestion' }" aria-current="page">
                  <v-icon name="fc-idea" /> Sugerencias
                </button>
              </li>
            </ul>
          </div>

          <Table :fields="currentTab == 'assigned' ? fieldsRules : fieldsSuggestions"
            :fetch-data="currentTab == 'assigned' ? getRulesAssigned : getSuggestions" ref="tableTabRef"
            :key="currentTab">
            <template #cell(actions)="{ row }">
              <div class="flex gap-5">
                <button v-if="currentTab == 'suggestion'" @click.prevent="syncRule(row)" v-tooltip="'Agregar regla'">
                  <v-icon fill="green" name="ri-checkbox-circle-line" />
                </button>
                <button v-if="currentTab == 'assigned'" @click.prevent="toast.info('Funcionalidad en desarrollo')"
                  v-tooltip="'Eliminar regla'">
                  <v-icon fill="red" name="fa-trash-alt" />
                </button>
              </div>

            </template>
          </Table>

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
const ruleModal = ref(false);
const name: Ref<string> = ref("");
const budget: Ref<number> = ref(0);
const id: Ref<number> = ref(0);
const typeAction: Ref<string> = ref("");
const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const tableTabRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const currentTab = ref("assigned");
const categoryId: Ref<number> = ref(0);
const fields = [
  {
    name: "Nombre",
    key: "name",
  },
  {
    name: "Presupuesto",
    key: "monthly_budget",
  },
  {
    name: "Gastado",
    key: "monthly_spent",
  },
  {
    name: "Disponible",
    key: "available",
  },
  {
    name: "Estado",
    key: "status",
  },
  {
    name: "Reglas asignadas",
    key: "categorization_rules_count",
  },
  {
    name: "Acciones",
    key: "actions",
  },
];

const fieldsRules = [
  {
    name: "Descripcion",
    key: "description",
  },
  {
    name: "Acciones",
    key: "actions",
  },
];

const fieldsSuggestions = [
  {
    name: "Descripcion",
    key: "description",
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

const getRulesAssigned = async (ctx = { per_page: 10, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page,
    category_id: categoryId.value
  }
  const { data } = await CategoryRepository.getRules(categoryId.value, params);
  paginate.value = data;
  return data;
};

const getSuggestions = async (ctx = { per_page: 10, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page,
    category_id: categoryId.value
  }
  const { data } = await CategoryRepository.getSuggestions(categoryId.value, params);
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

const openRuleModal = (category_id: number) => {
  categoryId.value = category_id;
  ruleModal.value = true;
}

const getParetoClassification = async () => {
  const { data } = await ParetoClassificationRepository.index();
  paretoClassification.value = data.data;
}

const changeTab = (assigned: string) => {
  currentTab.value = assigned;
}

const syncRule = async (rules: object) => {
  await CategoryRepository.syncRule(categoryId.value, { detail_id: (rules as any).id });
  toast.success("Regla sincronizada exitosamente", {
    timeout: 2000
  });
  if (tableTabRef.value) {
    (tableTabRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
}


onMounted(() => {
  getCategory();
  getParetoClassification();
});
</script>