<template>
  <div class="p-5">
    <div class="grid grid-cols-2 md:grid-cols-5 gap-4 p-5">
      <FilterCategory v-model="filterCategory" />
    </div>

    <div>
      <button class="btn-primary" @click="openModal('create')">
        Agregar
      </button>
    </div>
    <div>
      <Table :fields="fields" :fetch-data="getCategory" ref="tableRef">
        <template #cell(name)="{ row }">
          <span>{{ row.name }}</span>
          <!-- <v-icon v-if="row.pareto_classification.name == 'Ahorro'" fill="green" name="md-savings-outlined" />
          <v-icon v-if="row.pareto_classification.name == 'Variables'" fill="green" name="bi-coin" />
          <v-icon v-if="row.pareto_classification.name == 'Fijos'" fill="green" name="gi-take-my-money" /> -->
        </template>
        <template #cell(monthly_budget)="{ row }">
          <span class="text-center">S/. {{ row.monthly_budget }}</span>
        </template>
        <template #cell(monthly_spent)="{ row }">
          <span class="text-center">S/. {{ row.spent }}</span>
        </template>
        <template #cell(available)="{ row }">
          <span class="text-center">S/. {{ row.available_budget }}</span>
        </template>
        <template #cell(status)="{ row }">
          <div>
            <div class="inline-block mb-2 ms-[calc(25%-20px)] py-0.5 px-1.5  border  text-xs font-medium  rounded-lg "
              :class="textProgress(row.percentage_spent)">
              {{ row.percentage_spent }}%
            </div>
            <div class="flex w-full h-2 bg-gray-200 rounded-full overflow-hidden dark:bg-neutral-700" role="progressbar"
              aria-valuenow="25" aria-valuemin="0" aria-valuemax="100">
              <div
                class="flex flex-col justify-center rounded-full overflow-hidden bg-blue-600 text-xs text-white text-center whitespace-nowrap transition duration-500 dark:bg-blue-500"
                :class="bgProgress(row.percentage_spent)" :style="{ width: row.percentage_spent + '%' }"></div>
            </div>
          </div>
        </template>
        <template #cell(categorization_rules_count)="{ row }">
          <span @click="openRuleModal(row.id)"
            class="bg-orange-100 text-orange-800 text-xs font-medium me-2 px-1.5 py-0.5 rounded-full border border-orange-400 cursor-pointer">
            {{ row.rule_quantity }}
          </span>

        </template>
        <template #cell(actions)="{ row }">
          <div class="flex gap-5">
            <!-- <button @click="openRuleModal(row.id)" v-tooltip="'Reglas de categorizacion'">
              <v-icon fill="gray" name="md-settings-outlined" />
            </button> -->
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
import FilterCategory from "@/views/category/components/FilterCategory.vue";
import CategoryRepository from "@/repositories/CategoryRepository";
import { onMounted, ref, watch, type ComponentPublicInstance, type Ref } from "vue";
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
    class: "text-center"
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

const filterCategory: Ref<{ year: number, month: number }> = ref({
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1,
})

const paginate = ref({});
const paretoClassification: Ref<ICategory[]> = ref([]);
const pareto: Ref<number> = ref(0);

const bgProgress = (percentage: number) => {
  if (percentage <= 50) {
    return 'bg-green-600';
  } else if (percentage > 50 && percentage <= 80) {
    return 'bg-yellow-600';
  } else if (percentage > 80 && percentage <= 100) {
    return 'bg-orange-600';
  } else {
    return 'bg-red-600';
  }
};

const textProgress = (percentage: number) => {
  if (percentage <= 50) {
    return 'text-green-600 bg-green-50 border-green-200 dark:bg-green-800/30 dark:border-green-800 dark:text-green-500';
  } else if (percentage > 50 && percentage <= 80) {
    return 'text-yellow-600 bg-yellow-50 border-yellow-200 dark:bg-yellow-800/30 dark:border-yellow-800 dark:text-yellow-500';
  } else if (percentage > 80 && percentage <= 100) {
    return 'text-orange-600 bg-orange-50 border-orange-200 dark:bg-orange-800/30 dark:border-orange-800 dark:text-orange-500';
  } else {
    return 'text-red-600 bg-red-50 border-red-200 dark:bg-red-800/30 dark:border-red-800 dark:text-red-500';
  }
};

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
    page: ctx.page,
    year: filterCategory.value.year,
    month: filterCategory.value.month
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

watch(
  () => ({ ...filterCategory.value }),
  async (newVal, oldVal) => {
    if (tableRef.value && newVal != oldVal) {
      (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
    }
  },
  {
    immediate: true
  }
);

</script>