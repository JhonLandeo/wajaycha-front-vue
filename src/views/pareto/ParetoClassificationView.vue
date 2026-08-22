<template>
  <div class="p-5">

    <div class="flex justify-between items-center mb-5">
      <div class="flex items-center gap-4">
        <button class="btn btn-primary flex items-center gap-2" @click="openModal(ActionTypeEnum.CREATE)">
          <v-icon name="hi-plus" /> Agregar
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

    <!--
      Arriba de las tarjetas y no adentro de una: describe el reporte entero, no
      una banda. Es la unica cifra de esta pantalla cuyo denominador es el
      ingreso; el badge "Configurado %" de cada tarjeta sigue siendo el reparto
      interno entre bandas.
    -->
    <IncomeAllocationStrip v-if="paretoData.length > 0" :income="totalIncome" :budgeted="totalBudgeted" />

    <div v-if="paretoData.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <ParetoCard v-for="item in paretoData" :key="item.id" :id="item.id" :name="item.name"
        :percentage="item.percentage" :actual-percentage="item.actual_percentage" :budget="item.monthly_budget"
        :spent="item.spent" :percentage-spent="item.percentage_spent" :categories="item.categories"
        @category-reassigned="handleCategoryReassigned" @edit-category="handleEditCategory" @refresh="refreshTable"
        @edit="openModal(ActionTypeEnum.EDIT, { id: item.id })" />
    </div>

    <div v-else-if="!loading"
      class="flex flex-col items-center justify-center py-20 bg-gray-50 dark:bg-neutral-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-neutral-700 w-full">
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
import { onMounted } from "vue";
import ParetoCard from "@/views/pareto/components/ParetoCard.vue";
import IncomeAllocationStrip from "@/views/pareto/components/IncomeAllocationStrip.vue";
import EditOrCreateParetoModal from "@/views/pareto/components/EditOrCreateParetoModal.vue";
import EditOrCreateCategoryModal from "@/views/category/components/EditOrCreateCategoryModal.vue";

import { usePareto, ActionType } from "@/composables/usePareto";

const {
  modal,
  categoryModal,
  loading,
  currentParetoId,
  currentCategoryIdForEdit,
  currentAction,
  categoryAction,
  paretoData,
  totalIncome,
  totalBudgeted,
  filterMonth,
  filterYear,
  months,
  years,
  getParetoClassification,
  refreshTable,
  openModal,
  handleCategoryReassigned,
  handleEditCategory
} = usePareto();

const ActionTypeEnum = ActionType;

onMounted(async () => {
  await getParetoClassification();
});
</script>
