<template>
  <div class="p-5">

    <div class="flex justify-between items-center mb-5">
      <div class="flex items-center gap-4">
        <button class="btn btn-primary flex items-center gap-2" @click="openModal(ActionTypeEnum.CREATE)">
          <v-icon name="hi-solid-plus" /> Agregar
        </button>
        <div class="flex gap-2">
          <select v-model="filterMonth" class="form-input w-40">
            <option :value="null">Todos los meses</option>
            <option v-for="(month, index) in months" :key="index" :value="index + 1">
              {{ month }}
            </option>
          </select>
          <select v-model="filterYear" class="form-input w-32">
            <option :value="null">Todos los años</option>
            <option v-for="year in years" :key="year" :value="year">
              {{ year }}
            </option>
          </select>
        </div>
      </div>
    </div>

    <div v-if="paretoData.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <ParetoCard v-for="item in paretoData" :key="item.id" :id="item.id" :name="item.name"
        :percentage="item.percentage" :actual-percentage="item.actual_percentage" :budget="item.monthly_budget"
        :spent="item.spent" :percentage-spent="item.percentage_spent" :categories="item.categories"
        @category-reassigned="handleCategoryReassigned" @edit-category="handleEditCategory" @refresh="refreshTable"
        @edit="openModal(ActionTypeEnum.EDIT, { id: item.id })" />
    </div>

    <div v-else-if="!loading"
      class="flex flex-col items-center justify-center py-20 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 w-full">
      <v-icon name="hi-solid-search" scale="2.5" class="text-gray-300 mb-4" />
      <p class="text-gray-500">No se encontraron clasificaciones.</p>
    </div>

    <EditOrCreateParetoModal v-if="modal" :typeAction="currentAction" :paretoId="currentParetoId" v-model:modal="modal"
      @saved="refreshTable" />

    <EditOrCreateCategoryModal v-if="categoryModal" v-model:modal="categoryModal" :categoryId="currentCategoryIdForEdit"
      :typeAction="categoryAction" @saved="refreshTable" />
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref, computed, watch, type Ref } from "vue";

import { useToast } from "vue-toastification";

import ParetoCard from "@/views/pareto/components/ParetoCard.vue";
import EditOrCreateParetoModal from "@/views/pareto/components/EditOrCreateParetoModal.vue";
import EditOrCreateCategoryModal from "@/views/category/components/EditOrCreateCategoryModal.vue";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import CategoryRepository from "@/repositories/CategoryRepository";

import type { IParetoClassificationContext } from "@/repositories/interfaces/IParetoClassification";
import type { IPareto, IParetoCategory } from "@/views/pareto/interfaces/IPareto";

enum ActionType {
  CREATE = 'create',
  EDIT = 'edit'
}

const ActionTypeEnum = ActionType;

const toast = useToast();
const modal = ref(false);
const categoryModal = ref(false);
const loading = ref(false);
const currentParetoId: Ref<number> = ref(0);
const currentCategoryIdForEdit = ref(0);
const currentAction = ref<ActionType>(ActionType.CREATE);
const categoryAction = ref<ActionType>(ActionType.EDIT);
const paretoData = ref<IPareto[]>([]);

const filterMonth = ref<number | null>(new Date().getMonth() + 1);
const filterYear = ref<number | null>(new Date().getFullYear());

const months = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

const years = computed(() => {
  const currentYear = new Date().getFullYear();
  const startYear = 2024;
  const yearsArray = [];
  for (let y = startYear; y <= currentYear + 1; y++) {
    yearsArray.push(y);
  }
  return yearsArray;
});

const getParetoClassification = async (ctx: IParetoClassificationContext = { per_page: 10, page: 1 }) => {
  if (loading.value) return;
  loading.value = true;
  try {
    const params = {
      per_page: ctx.per_page,
      page: ctx.page,
      month: filterMonth.value,
      year: filterYear.value
    }
    const response = await ParetoClassificationRepository.index(params);
    if (response && response.data) {
      paretoData.value = response.data.data || [];
      return response.data;
    }
  } catch (error) {
    console.error("Error fetching Pareto classifications:", error);
    toast.error("Error al cargar las clasificaciones");
  } finally {
    loading.value = false;
  }
};

const refreshTable = () => {
  getParetoClassification();
};

const openModal = (type: ActionType, data?: { id: number }) => {
  currentAction.value = type;
  currentParetoId.value = data?.id ?? 0;
  modal.value = true;
};

const handleCategoryReassigned = async ({ categoryId, newParetoId }: { categoryId: number, newParetoId: number }) => {
  try {
    await CategoryRepository.patchPareto(categoryId, newParetoId);
    toast.success("Categoría reasignada correctamente");
    refreshTable();
  } catch (error) {
    console.error("Error reassigning category:", error);
    toast.error("Error al reasignar la categoría");
    refreshTable(); // Refresh to restore state
  }
};

const handleEditCategory = (category: IParetoCategory) => {
  currentCategoryIdForEdit.value = category.id;
  categoryAction.value = ActionTypeEnum.EDIT;
  categoryModal.value = true;
};

onMounted(async () => {
  await getParetoClassification();
});

watch([filterMonth, filterYear], () => {
  refreshTable();
});
</script>
