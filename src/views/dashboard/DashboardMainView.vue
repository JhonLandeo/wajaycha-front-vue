<template>
  <div class="h-full bg-gray-50/50 dark:bg-neutral-900/50 p-3 md:p-4 flex flex-col gap-3 md:gap-4 overflow-y-auto">
    <!-- Compact Header -->
    <header class="card flex-shrink-0 px-5 py-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-1 h-6 bg-primary rounded-full"></div>
          <h1 class="text-lg font-black text-gray-900 dark:text-neutral-50 tracking-tight">Dashboard</h1>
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

    <!-- Content Area: Fixed Height with Overflow control -->
    <div
      class="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 pr-1">

      <!-- Main Activity Chart (Weekly) -->
      <div
        class="card-lg md:col-span-6 p-4 flex flex-col min-h-[350px]">
        <MovementsByWeek :dataWeekly="weeklyData" v-model:is-checked-weekly="isCheckedWeekly" class="h-full" />
      </div>

      <!-- Category Distribution -->
      <div
        class="card-lg md:col-span-4 p-4 flex flex-col min-h-[350px]">
        <TransactionByCategory :data="categoryByTransaction" class="h-full" />
      </div>

      <!-- KPI Cards Stack (Vertical) -->
      <div class="md:col-span-2 flex flex-col gap-2 min-h-[350px]">
        <CardMovements 
          v-for="card in cardData" 
          :key="card.title" 
          :title="card.title" 
          :amount="card.amount" 
          :typeTransaction="card.type"
          class="!p-3 !rounded-2xl flex-1 flex flex-col justify-center" 
        />
      </div>

      <!-- Monthly Summary (Compact) -->
      <div
        class="card-lg md:col-span-7 lg:col-span-7 p-4 flex flex-col min-h-[350px]">
        <MovementsByMonth :dataMonthly="monthlyData" v-model:isChecked="isChecked" class="h-full" />
      </div>

      <!--
        Distribution Donuts (Recurring).

        `grid-cols-2` era incondicional: en 360 px cada dona quedaba con unos
        165 px, y como el total va escrito DENTRO del agujero, "S/. 12,345.67"
        a 16 px medía más que el hueco y se montaba sobre el anillo. Apiladas
        hasta sm cada una recibe el ancho completo y el número entra sobrado.

        El alto mínimo pasó del contenedor a cada tarjeta. En el contenedor,
        apilar dos donas dentro de un `min-h-[320px]` les dejaba ~155 px a cada
        una, que es peor que el problema que se estaba arreglando.
      -->
      <div class="md:col-span-5 lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          class="card-lg p-3 min-h-[280px]">
          <RecurringExpenses :topData="topDataExpense" class="h-full" />
        </div>
        <div
          class="card-lg p-3 min-h-[280px]">
          <RecurringIncome :topData="topDataIncome" class="h-full" />
        </div>
      </div>
    </div>

    <!-- Sliding Filter Drawer -->
    <BaseDrawer v-model="showFilters" title="Filtros del resumen">
      <BaseDynamicFilter v-model="filterDashboard" :config="filterConfig" grid-class="grid grid-cols-1 gap-4" />
    </BaseDrawer>
  </div>
</template>

<script setup lang="ts">
import MovementsByWeek from "@/views/dashboard/components/MovementsByWeek.vue";
import TransactionByCategory from "@/views/dashboard/components/TransactionByCategory.vue";
import MovementsByMonth from "@/views/dashboard/components/MovementsByMonth.vue";
import RecurringExpenses from "@/views/dashboard/components/RecurringExpenses.vue";
import RecurringIncome from "@/views/dashboard/components/RecurringIncome.vue";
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
  isChecked,
  isCheckedWeekly,
  cardData,
  topDataExpense,
  topDataIncome,
  weeklyData,
  monthlyData,
  categoryByTransaction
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
