<template>
  <div class="h-screen bg-gray-50/50 dark:bg-neutral-900/50 p-4 md:p-6 overflow-hidden flex flex-col">
    <!-- Header Section -->
    <div class="flex-shrink-0 mb-4">
      <div class="card-lg p-4">
        <div class="flex flex-col md:flex-row md:flex-wrap md:items-center gap-4">
          <div class="flex flex-1 items-center gap-3 min-w-0">
            <!-- Search Bar (Always visible) -->
            <div class="relative flex-1 max-w-md">
              <span class="absolute inset-y-0 left-0 flex items-center pl-3">
                <v-icon name="hi-search" class="text-gray-400" />
              </span>
              <input v-model="filterCategory.search" type="text" placeholder="Buscar..."
                class="form-input !pl-12 w-full bg-gray-50 dark:bg-neutral-900 border-transparent rounded-2xl h-10 text-sm focus:bg-white" />
            </div>

            <button v-if="!filtersInline" @click="showFilters = !showFilters"
              :class="[showFilters ? 'bg-primary text-white border-primary shadow-primary/20' : 'bg-white dark:bg-neutral-800 text-gray-500 border-gray-100 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700/50']"
              class="flex items-center justify-center w-10 h-10 rounded-2xl transition-all border shadow-sm active:scale-95 group"
              :aria-expanded="showFilters"
              title="Filtros" aria-label="Mostrar filtros">
              <v-icon name="hi-adjustments" :class="{ 'scale-110': showFilters }" class="transition-transform" />
            </button>
          </div>

          <!--
            Filtros en la misma fila que los botones. El `compact` esconde las
            etiquetas para que la altura coincida con la de los demás controles
            y no se pierda una fila entera.
          -->
          <div v-if="filtersInline" :class="inlineFilterContainerClass" class="shrink-0">
            <BaseDynamicFilter
              v-model="filterCategory"
              :config="filterConfig"
              :grid-class="inlineFilterGridClass"
              compact />
          </div>

          <div class="flex items-center gap-3 shrink-0">
            <!-- View Toggle (Independent Buttons) -->
            <div class="flex items-center gap-2">
              <button @click="viewMode = 'grid'"
                :class="[viewMode === 'grid' ? 'bg-primary text-white shadow-md shadow-primary/20 scale-105' : 'bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-500 hover:bg-gray-50']"
                class="flex items-center gap-2 px-3 h-10 rounded-xl transition-all" title="Vista de tarjetas">
                <v-icon name="hi-view-grid" />
              </button>
              <button @click="viewMode = 'table'"
                :class="[viewMode === 'table' ? 'bg-primary text-white shadow-md shadow-primary/20 scale-105' : 'bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-500 hover:bg-gray-50']"
                class="flex items-center gap-2 px-3 h-10 rounded-xl transition-all" title="Vista de tabla">
                <v-icon name="hi-view-list" />
              </button>
            </div>

            <button @click="openModal(ActionType.CREATE)"
              class="btn-primary flex items-center gap-2 px-6 h-10 rounded-xl shadow-lg shadow-primary/20 active:scale-95 transition-all text-sm font-bold">
              <v-icon name="hi-plus" />
              <span>Nueva</span>
            </button>
          </div>
        </div>

      </div>

      <!-- Sliding Filter Drawer -->
      <BaseDrawer v-model="showFilters" title="Filtros de categorías">
        <BaseDynamicFilter v-model="filterCategory" :config="filterConfig" grid-class="grid grid-cols-1 gap-4" />
      </BaseDrawer>
    </div>

    <div class="flex-1 min-h-0 overflow-hidden">
      <TablePaginate ref="tableRef" :fields="fields" :fetch-data="getCategory" class="h-full">

        <template #custom-display="{ items, loading }" v-if="viewMode === 'grid'">
          <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <div v-for="i in 8" :key="i" class="h-64 bg-gray-100 dark:bg-neutral-800 animate-pulse rounded-2xl"></div>
          </div>
          <div v-else-if="items.length" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-1">
            <CategoryCard v-for="item in items" :key="item.id" :category="item"
              @edit="openModal(ActionType.EDIT, $event)" @delete="deleteCategory" @rules="openRules" />
          </div>
          <div v-else class="flex flex-col items-center justify-center p-20 text-gray-400">
            <v-icon name="hi-search" scale="3" class="mb-4 opacity-20" />
            <p class="text-xl font-medium">No se encontraron categorías</p>
            <p class="text-sm">Intenta ajustar los filtros o el término de búsqueda</p>
          </div>
        </template>

        <!-- Table Cells (Used only in table mode) -->
        <template #cell(name)="{ row }">
          <span class="font-medium text-gray-700 dark:text-gray-200">{{ row.name }}</span>
        </template>

        <template #cell(monthly_budget)="{ row }">
          <span class="text-center block">
            {{ formatCurrency(row.monthly_budget) }}
            <!--
              La columna se llama "Presupuesto" y la de al lado "Gastado" trae el
              mes. Sin esta marca, S/ 1,200.00 al año se lee al lado de un gasto
              mensual como si fueran la misma unidad.
            -->
            <span v-if="row.budget_period === 'yearly'"
              class="ml-1 text-[10px] uppercase font-bold tracking-widest text-amber-600">/ año</span>
          </span>
        </template>
        <template #cell(monthly_spent)="{ row }">
          <span class="text-center block">{{ formatCurrency(row.spent) }}</span>
        </template>
        <template #cell(available)="{ row }">
          <span class="text-center block font-bold"
            :class="row.available_budget < 0 ? 'text-red-500' : 'text-green-600'">
            {{ formatCurrency(row.available_budget) }}
          </span>
        </template>

        <template #cell(status)="{ row }">
          <div class="w-full max-w-[140px] text-center">
            <div class="inline-block mb-2 py-0.5 px-1.5 border text-xs font-medium rounded-lg"
              :class="textProgress(row.percentage_spent)">
              {{ row.percentage_spent }}%
            </div>
            <div class="flex w-full h-2 bg-gray-200 rounded-full overflow-hidden dark:bg-neutral-700"
              role="progressbar">
              <div
                class="flex flex-col justify-center rounded-full overflow-hidden text-xs text-white text-center whitespace-nowrap transition-all duration-500"
                :class="bgProgress(row.percentage_spent)" :style="{ width: `${Math.min(row.percentage_spent, 100)}%` }">
              </div>
            </div>
          </div>
        </template>

        <template #cell(categorization_rules_count)="{ row }">
          <button @click="openRules(row.id)"
            class="bg-orange-100 dark:bg-orange-900/30 hover:bg-orange-200 dark:hover:bg-orange-900/50 text-orange-800 dark:text-orange-500 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border border-orange-400 dark:border-orange-800 transition-colors">
            {{ row.rule_quantity }} reglas
          </button>
        </template>

        <template #cell(actions)="{ row }">
          <div class="flex gap-3 justify-center">
            <button @click="openModal(ActionType.EDIT, row)" title="Editar">
              <v-icon fill="orange" name="fa-edit" />
            </button>
            <button @click="deleteCategory(row.id)" title="Eliminar">
              <v-icon fill="red" name="fa-trash-alt" />
            </button>
          </div>
        </template>
      </TablePaginate>
    </div>
  </div>

  <EditOrCreateCategoryModal v-if="modal" v-model:modal="modal" :categoryId="currentCategoryId"
    :typeAction="currentAction" @saved="refreshTable" />

</template>

<script lang="ts" setup>
import { ref, computed, watch } from "vue";
import { useRouter } from "vue-router";
import { formatCurrency } from "@/utils/formatters";

// Componentes
import TablePaginate from "@/components/TablePaginate.vue";
import BaseDrawer from "@/components/BaseDrawer.vue";
import BaseDynamicFilter from "@/components/BaseDynamicFilter.vue";
import type { FilterItem } from "@/components/BaseDynamicFilter.vue";
import CategoryCard from "@/views/category/components/CategoryCard.vue";
import EditOrCreateCategoryModal from "@/views/category/components/EditOrCreateCategoryModal.vue";

import { useCategories, ActionType } from "@/composables/useCategories";
import { useInlineFilters } from "@/composables/useInlineFilters";

// --- ESTADO Y TABLA ---
const viewMode = ref<'table' | 'grid'>('grid');
const showFilters = ref(false);
const tableRef = ref<InstanceType<typeof TablePaginate> | null>(null);

const refreshTable = () => {
  tableRef.value?.refresh();
};

const {
  modal,
  currentCategoryId,
  currentAction,
  filterCategory,
  getCategory,
  deleteCategory,
  openModal
} = useCategories(refreshTable);

const router = useRouter();

/**
 * Las reglas viven en su propia URL. La navegación es cosa de la vista y no
 * del composable: meterle el router adentro lo ataría a vue-router para algo
 * que ninguna de sus otras responsabilidades necesita.
 */
const openRules = (id: number) => router.push({ name: 'category-rules', params: { id } });

const filterConfig = computed<FilterItem[]>(() => [
  {
    key: 'year',
    label: 'Año',
    type: 'v-select',
    options: [
      { id: null, name: 'Todos' },
      ...Array.from({ length: new Date().getFullYear() - 2021 + 1 }, (_, i) => ({
        id: 2021 + i,
        name: 2021 + i
      })).reverse()
    ],
    props: {
      clearable: false
    }
  },
  {
    key: 'month',
    label: 'Mes',
    type: 'v-select',
    options: [
      { id: null, name: 'Todos' },
      { id: 1, name: 'Enero' },
      { id: 2, name: 'Febrero' },
      { id: 3, name: 'Marzo' },
      { id: 4, name: 'Abril' },
      { id: 5, name: 'Mayo' },
      { id: 6, name: 'Junio' },
      { id: 7, name: 'Julio' },
      { id: 8, name: 'Agosto' },
      { id: 9, name: 'Septiembre' },
      { id: 10, name: 'Octubre' },
      { id: 11, name: 'Noviembre' },
      { id: 12, name: 'Diciembre' }
    ],
    props: {
      clearable: false
    }
  }
]);

// Este header también carga buscador, toggle de vista y botón "Nueva": los
// filtros necesitan más ancho que en el dashboard para entrar en la misma fila.
const { filtersInline, inlineFilterGridClass, inlineFilterContainerClass } = useInlineFilters(filterConfig, {
  two: 1024,
  three: 1280
});

watch(filtersInline, (isInline) => {
  // Si la ventana creció mientras el drawer estaba abierto, no dejarlo tapando
  // filtros que ya se ven en la página.
  if (isInline) {
    showFilters.value = false;
  }
});

const fields = [
  { name: "Nombre", key: "name" },
  { name: "Presupuesto", key: "monthly_budget", class: "text-center" },
  { name: "Gastado", key: "monthly_spent", class: "text-center" },
  { name: "Disponible", key: "available", class: "text-center" },
  { name: "Estado", key: "status", class: "w-32" },
  { name: "Reglas asignadas", key: "categorization_rules_count", class: "text-center" },
  { name: "Acciones", key: "actions", class: "text-center" },
];

// --- HELPERS (Puros) ---
const bgProgress = (percentage: number) => {
  if (percentage <= 50) return 'bg-green-600 dark:bg-green-500';
  if (percentage <= 80) return 'bg-yellow-500 dark:bg-yellow-500';
  return 'bg-red-600 dark:bg-red-500';
};

const textProgress = (percentage: number) => {
  if (percentage <= 50) return 'text-green-700 bg-green-100 border-green-300 dark:bg-green-900/40 dark:border-green-700 dark:text-green-400';
  if (percentage <= 80) return 'text-yellow-700 bg-yellow-100 border-yellow-300 dark:bg-yellow-900/40 dark:border-yellow-700 dark:text-yellow-400';
  return 'text-red-700 bg-red-100 border-red-300 dark:bg-red-900/40 dark:border-red-700 dark:text-red-400';
};
</script>