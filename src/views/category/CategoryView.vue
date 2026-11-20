<template>
  <div class="flex h-screen flex-col overflow-hidden bg-surface-raised/50 p-4 md:p-6">
    <!-- Header Section -->
    <div class="flex-shrink-0 mb-4">
      <Card size="lg" padding="md">
        <div class="flex flex-col md:flex-row md:flex-wrap md:items-center gap-4">
          <div class="flex flex-1 items-center gap-3 min-w-0">
            <!-- Search Bar (Always visible) -->
            <div class="relative flex-1 max-w-md">
              <span class="absolute inset-y-0 left-0 flex items-center pl-3">
                <v-icon name="hi-search" class="text-ink-faint" />
              </span>
              <input v-model="filterCategory.search" type="text" placeholder="Buscar..."
                class="form-input !pl-12 w-full bg-surface-raised border-transparent rounded-2xl h-10 text-sm focus:bg-surface" />
            </div>

            <IconButton
              v-if="!filtersInline"
              icon="hi-adjustments"
              :label="showFilters ? 'Ocultar filtros' : 'Mostrar filtros'"
              variant="outline"
              :selected="showFilters"
              :expanded="showFilters"
              @click="showFilters = !showFilters" />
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
              <IconButton icon="hi-view-grid" label="Vista de tarjetas" :selected="viewMode === 'grid'"
                @click="viewMode = 'grid'" />
              <IconButton icon="hi-view-list" label="Vista de tabla" :selected="viewMode === 'table'"
                @click="viewMode = 'table'" />
            </div>

            <Button @click="openModal(ActionType.CREATE)">
              <template #leading>
                <v-icon name="hi-plus" />
              </template>
              Nueva
            </Button>
          </div>
        </div>

      </Card>

      <!-- Sliding Filter Drawer -->
      <BaseDrawer v-model="showFilters" title="Filtros de categorías">
        <BaseDynamicFilter v-model="filterCategory" :config="filterConfig" grid-class="grid grid-cols-1 gap-4" />
      </BaseDrawer>
    </div>

    <div class="flex-1 min-h-0 overflow-hidden">
      <TablePaginate ref="tableRef" :fields="fields" :fetch-data="getCategory" class="h-full">

        <template #custom-display="{ items, loading }" v-if="viewMode === 'grid'">
          <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <div v-for="i in 8" :key="i" class="h-64 bg-surface-hover animate-pulse rounded-2xl"></div>
          </div>
          <div v-else-if="items.length" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-1">
            <CategoryCard v-for="item in items" :key="item.id" :category="item"
              @edit="openModal(ActionType.EDIT, $event)" @delete="requestDelete" @rules="openRules" />
          </div>
          <div v-else class="p-20">
            <EmptyState
              icon="hi-search"
              title="No se encontraron categorías"
              description="Intenta ajustar los filtros o el término de búsqueda" />
          </div>
        </template>

        <!-- Table Cells (Used only in table mode) -->
        <template #cell(name)="{ row }">
          <span class="font-medium text-ink-soft">{{ row.name }}</span>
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
              class="ml-1 text-2xs uppercase font-bold tracking-widest text-warning">/ año</span>
          </span>
        </template>
        <template #cell(monthly_spent)="{ row }">
          <span class="text-center block">{{ formatCurrency(row.spent) }}</span>
        </template>
        <template #cell(available)="{ row }">
          <span class="text-center block font-bold"
            :class="row.available_budget < 0 ? 'text-danger' : 'text-success'">
            {{ formatCurrency(row.available_budget) }}
          </span>
        </template>

        <template #cell(status)="{ row }">
          <div class="w-36 text-center">
            <div class="inline-block mb-2 py-0.5 px-1.5 border text-xs font-medium rounded-lg"
              :class="textProgress(row.percentage_spent)">
              {{ row.percentage_spent }}%
            </div>
            <div class="flex w-full h-2 bg-surface-hover rounded-full overflow-hidden"
              role="progressbar">
              <div
                class="flex flex-col justify-center rounded-full overflow-hidden text-xs text-white text-center whitespace-nowrap transition-all duration-500"
                :class="bgProgress(row.percentage_spent)" :style="{ width: `${Math.min(row.percentage_spent, 100)}%` }">
              </div>
            </div>
          </div>
        </template>

        <template #cell(categorization_rules_count)="{ row }">
          <button type="button" :aria-label="`Ver las reglas de ${row.name}`" @click="openRules(row.id)">
            <Badge variant="warning">{{ row.rule_quantity }} reglas</Badge>
          </button>
        </template>

        <template #cell(actions)="{ row }">
          <div class="flex gap-3 justify-center">
            <IconButton icon="fa-edit" label="Editar categoría" tone="info"
              @click="openModal(ActionType.EDIT, row)" />
            <IconButton icon="fa-trash-alt" label="Eliminar categoría" variant="danger"
              @click="requestDelete(row.id)" />
          </div>
        </template>
      </TablePaginate>
    </div>
  </div>

  <EditOrCreateCategoryModal v-if="modal" v-model:modal="modal" :categoryId="currentCategoryId"
    :typeAction="currentAction" @saved="refreshTable" />

  <ConfirmDialog
    v-model="confirmDeleteOpen"
    title="Eliminar categoría"
    message="Esta acción eliminará la categoría permanentemente."
    confirm-text="Sí, eliminar"
    :loading="deleting"
    @confirm="confirmDelete" />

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
import Badge from "@/components/Badge.vue";
import Button from "@/components/Button.vue";
import Card from "@/components/Card.vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import IconButton from "@/components/IconButton.vue";
import CategoryCard from "@/views/category/components/CategoryCard.vue";
import EditOrCreateCategoryModal from "@/views/category/components/EditOrCreateCategoryModal.vue";

import { useCategories, ActionType } from "@/composables/useCategories";
import { useInlineFilters } from "@/composables/useInlineFilters";

// --- ESTADO Y TABLA ---
const viewMode = ref<'table' | 'grid'>('grid');
const showFilters = ref(false);
const tableRef = ref<InstanceType<typeof TablePaginate> | null>(null);

const confirmDeleteOpen = ref(false);
const pendingDeleteId = ref<number | null>(null);
const deleting = ref(false);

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

/**
 * La confirmación destructiva es de la vista, no del composable: el composable
 * no puede montar un diálogo y `Swal` dejaba el texto fuera del design system.
 */
const requestDelete = (id: number) => {
  pendingDeleteId.value = id;
  confirmDeleteOpen.value = true;
};

const confirmDelete = async () => {
  const id = pendingDeleteId.value;
  if (id === null) return;

  deleting.value = true;
  await deleteCategory(id);
  deleting.value = false;
  confirmDeleteOpen.value = false;
  pendingDeleteId.value = null;
};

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
  if (percentage <= 50) return 'bg-success';
  if (percentage <= 80) return 'bg-warning';
  return 'bg-danger';
};

const textProgress = (percentage: number) => {
  if (percentage <= 50) return 'text-success bg-success/10 border-success/30';
  if (percentage <= 80) return 'text-warning bg-warning/10 border-warning/30';
  return 'text-danger bg-danger/10 border-danger/30';
};
</script>