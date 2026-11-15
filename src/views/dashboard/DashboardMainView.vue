<template>
  <div class="h-full bg-gray-50/50 dark:bg-neutral-900/50 p-3 md:p-4 flex flex-col gap-3 md:gap-4 overflow-y-auto">
    <!-- Compact Header -->
    <header class="card flex-shrink-0 px-5 py-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-1 h-6 bg-primary rounded-full"></div>
          <h1 class="text-lg font-black text-gray-900 dark:text-neutral-50 tracking-tight">Dashboard</h1>
          <span
            v-if="loading"
            class="text-xs font-semibold text-gray-400 dark:text-neutral-500"
            role="status"
            aria-live="polite"
          >
            Actualizando…
          </span>
        </div>

        <!--
          Los filtros viven en la misma fila que el título para no gastar una
          fila extra. `compact` oculta las etiquetas y los deja a la altura de
          los botones; el ancho máximo evita que dos campos se estiren por todo
          el header.
        -->
        <div v-if="filtersInline" :class="inlineFilterContainerClass" class="shrink-0">
          <BaseDynamicFilter
            v-model="filterDashboard"
            :config="filterConfig"
            :grid-class="inlineFilterGridClass"
            compact />
        </div>

        <!--
          El botón solo aparece cuando los filtros no entran en la página. Con
          pocos campos y ancho suficiente, mostrarlos directo ahorra un toque y
          deja ver el estado activo sin abrir nada.
        -->
        <button v-else @click="showFilters = !showFilters"
          :class="[showFilters ? 'bg-primary text-white border-primary shadow-primary/20' : 'bg-white dark:bg-neutral-800 text-gray-500 border-gray-100 dark:border-neutral-700']"
          class="flex items-center justify-center w-9 h-9 rounded-xl transition-all border shadow-sm active:scale-95 group"
          :aria-expanded="showFilters"
          aria-label="Abrir filtros del resumen"
          title="Filtros">
          <v-icon name="hi-adjustments" :class="{ 'scale-110': showFilters }" class="transition-transform" scale="0.9" />
        </button>
      </div>
    </header>

    <p
      v-if="error"
      class="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
      role="alert"
      aria-live="polite"
    >
      <v-icon name="hi-exclamation-circle" scale="0.9" />
      {{ error }}
    </p>

    <!-- KPIs with period-over-period context -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3" :aria-busy="loading">
      <template v-if="cardData.length > 0">
        <CardMovements
          v-for="card in cardData"
          :key="card.title"
          :title="card.title"
          :amount="card.amount"
          :typeTransaction="card.type"
          :unit="card.unit ?? 'currency'"
          :delta="card.delta ?? null"
          :deltaUnit="card.deltaUnit ?? 'percent'"
          :deltaGoodWhen="card.deltaGoodWhen ?? 'up'"
          class="!p-4" />
      </template>
      <template v-else>
        <div
          v-for="slot in 4"
          :key="slot"
          class="card h-[86px] animate-pulse bg-gray-100 dark:bg-neutral-800"
          aria-hidden="true" />
      </template>
    </div>

    <div class="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 pr-1">
      <!-- Category Pareto: where the money actually goes -->
      <div class="card-lg md:col-span-7 p-4 flex flex-col min-h-[380px]">
        <CategoryPareto
          :points="pareto.points"
          :total="pareto.total"
          :categories-for-80="pareto.categoriesFor80"
          :category-count="pareto.categoryCount"
          class="h-full" />
      </div>

      <!-- Budget pace: the actionable one, next to the Pareto reading -->
      <div class="card-lg md:col-span-5 p-4 flex flex-col min-h-[380px]">
        <BudgetPace :pace="pace" class="h-full" />
      </div>

      <!-- Year trend -->
      <div class="card-lg md:col-span-7 p-4 flex flex-col min-h-[320px]">
        <SpendTrend :data="monthlyTrend" class="h-full" />
      </div>

      <!-- Largest movements: context the donuts never gave -->
      <div class="card-lg md:col-span-5 p-4 flex flex-col min-h-[380px]">
        <TopMovements
          :expenses="topDataExpense"
          :incomes="topDataIncome"
          :total-expense="totalExpense"
          :total-income="totalIncome"
          class="h-full" />
      </div>
    </div>

    <!-- Sliding Filter Drawer -->
    <BaseDrawer v-model="showFilters" title="Filtros del resumen">
      <BaseDynamicFilter v-model="filterDashboard" :config="filterConfig" grid-class="grid grid-cols-1 gap-4" />
    </BaseDrawer>
  </div>
</template>

<script setup lang="ts">
import CategoryPareto from "@/views/dashboard/components/CategoryPareto.vue";
import BudgetPace from "@/views/dashboard/components/BudgetPace.vue";
import TopMovements from "@/views/dashboard/components/TopMovements.vue";
import SpendTrend from "@/views/dashboard/components/SpendTrend.vue";
import CardMovements from "@/views/dashboard/components/CardMovements.vue";
import BaseDrawer from "@/components/BaseDrawer.vue";
import BaseDynamicFilter from "@/components/BaseDynamicFilter.vue";
import type { FilterItem } from "@/components/BaseDynamicFilter.vue";

import { useDashboard } from "@/composables/useDashboard";
import { useInlineFilters } from "@/composables/useInlineFilters";
import { ref, computed, watch } from "vue";

const showFilters = ref(false);

const {
  filterDashboard,
  loading,
  error,
  cardData,
  topDataExpense,
  topDataIncome,
  totalIncome,
  totalExpense,
  monthlyTrend,
  pareto,
  pace
} = useDashboard();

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

const { filtersInline, inlineFilterGridClass, inlineFilterContainerClass } = useInlineFilters(filterConfig);

watch(filtersInline, (isInline) => {
  // Si la ventana creció mientras el drawer estaba abierto, no dejarlo tapando
  // filtros que ya se ven en la página.
  if (isInline) {
    showFilters.value = false;
  }
});
</script>

<style scoped></style>
