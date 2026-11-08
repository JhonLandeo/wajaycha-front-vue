<template>
  <div class="min-w-0 p-4 md:p-5">

    <!--
      `flex-col` primero: con `w-40` y `w-32` fijos, los dos selects mas el
      boton no entran en 360 px y se desbordaban de costado. En un telefono el
      filtro ocupa una fila propia y cada select toma la mitad.
    -->
    <div class="mb-5">
      <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <button class="btn btn-primary flex min-h-[44px] items-center justify-center gap-2" @click="openModal(ActionTypeEnum.CREATE)">
          <v-icon name="hi-plus" aria-hidden="true" /> Agregar
        </button>
        <div class="flex gap-2">
          <BaseSelect v-model="filterMonth" :options="monthOptions" class="min-w-0 flex-1 md:w-40 md:flex-none"
            aria-label="Filtrar por mes" />
          <BaseSelect v-model="filterYear" :options="yearOptions" class="min-w-0 flex-1 md:w-32 md:flex-none"
            aria-label="Filtrar por año" />
        </div>
      </div>

      <PlannedIncomeSummary v-if="paretoData.length > 0" class="mt-3" :planned-income="plannedIncome"
        :allocated="totalBudgeted" />
    </div>

    <!--
      Dos arboles distintos, no el mismo escondido con `hidden md:block`.

      En un telefono esta pantalla se usa para VER si el mes va bien, y la
      tarjeta de escritorio contesta otra cosa: trae seis cifras de cabecera y
      abre las categorias y los sobres expandidos, lo que en una sola columna es
      scroll infinito. Peor: su forma de mover una categoria es arrastrarla a
      otra banda, y con `grid-cols-1` la banda destino nunca esta en pantalla al
      mismo tiempo que la de origen. Ese gesto no se arregla en movil, no
      corresponde — vive un nivel mas adentro, en la pantalla de la banda.
    -->
    <div v-if="isMobile && paretoData.length > 0" class="card divide-y divide-gray-100 overflow-hidden dark:divide-neutral-700">
      <ParetoBandRow v-for="item in paretoData" :key="item.id" :to="bandLink(item.id)" :name="item.name"
        :budget="item.monthly_budget" :spent="item.spent" :percentage-spent="item.percentage_spent" />
    </div>

    <div v-else-if="paretoData.length > 0" class="grid min-w-0 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <ParetoCard v-for="item in paretoData" :key="item.id" :id="item.id" :name="item.name"
        :percentage="item.percentage" :actual-percentage="item.actual_percentage" :budget="item.monthly_budget"
        :spent="item.spent" :percentage-spent="item.percentage_spent" :categories="item.categories"
        @category-reassigned="handleCategoryReassigned" @edit-category="handleEditCategory" @refresh="refreshTable"
        @edit="openModal(ActionTypeEnum.EDIT, { id: item.id })" @view-transactions="viewCategoryTransactions" />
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

    <CategoryTransactionsDrawer :show="showTransactions" :category="transactionsCategory" :year="filterYear"
      :month="filterMonth" :transactions-route="transactionsRoute" @close="showTransactions = false" />
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter, type RouteLocationRaw } from "vue-router";
import ParetoCard from "@/views/pareto/components/ParetoCard.vue";
import ParetoBandRow from "@/views/pareto/components/ParetoBandRow.vue";
import EditOrCreateParetoModal from "@/views/pareto/components/EditOrCreateParetoModal.vue";
import EditOrCreateCategoryModal from "@/views/category/components/EditOrCreateCategoryModal.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import CategoryTransactionsDrawer from "@/views/pareto/components/CategoryTransactionsDrawer.vue";
import PlannedIncomeSummary from "@/views/pareto/components/PlannedIncomeSummary.vue";
import type { IParetoCategory } from "@/interfaces/IPareto";
import { useIsMobile } from "@/composables/useMediaQuery";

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
  plannedIncome,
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

const monthOptions = computed(() => [
  { value: null, label: 'Todos los meses' },
  ...months.map((month, index) => ({ value: index + 1, label: month }))
]);

const yearOptions = computed(() => [
  { value: null, label: 'Todos los años' },
  ...years.value.map((year) => ({ value: year, label: String(year) }))
]);

const ActionTypeEnum = ActionType;
const isMobile = useIsMobile();
const route = useRoute();
const router = useRouter();

/**
 * El periodo se refleja en la URL, no porque haga falta para pedir los datos
 * —el composable ya lo tiene en memoria— sino porque la pantalla de la banda
 * es una ruta: sin esto, volver de una banda devolvia al mes actual y no al
 * que el usuario estaba mirando.
 *
 * La sincronizacion vive acá y no en `usePareto` a proposito: el composable no
 * conoce el router, y meterselo obligaria a montar uno en cada test suyo.
 */
const periodQuery = computed(() => ({
  ...(filterMonth.value ? { month: String(filterMonth.value) } : {}),
  ...(filterYear.value ? { year: String(filterYear.value) } : {})
}));

const bandLink = (id: number): RouteLocationRaw => ({
  name: "pareto-band",
  params: { id },
  query: periodQuery.value
});

const transactionsCategory = ref<IParetoCategory | null>(null);
const showTransactions = ref(false);

const viewCategoryTransactions = (category: IParetoCategory) => {
  transactionsCategory.value = category;
  showTransactions.value = true;
};

const transactionsRoute = computed<RouteLocationRaw>(() => {
  const category = transactionsCategory.value;
  const isEnvelope = category?.budget_period === 'yearly';

  return {
    name: 'transaction',
    query: {
      ...(category ? { category: String(category.id) } : {}),
      ...(isEnvelope ? { month: 'all' } : (filterMonth.value ? { month: String(filterMonth.value) } : {})),
      ...(filterYear.value ? { year: String(filterYear.value) } : {})
    }
  };
});

watch([filterMonth, filterYear], () => {
  router.replace({ query: periodQuery.value });
});

onMounted(async () => {
  // Un filtro en la URL gana sobre el mes actual: es de donde vuelve el usuario.
  const month = Number(route.query.month);
  const year = Number(route.query.year);
  let adopted = false;
  if (Number.isFinite(month) && month > 0) { filterMonth.value = month; adopted = true; }
  if (Number.isFinite(year) && year > 0) { filterYear.value = year; adopted = true; }

  // Tocar un filtro ya dispara el `watch` de `usePareto`, que recarga. Pedir
  // los datos tambien aca haria dos llamadas para la misma pantalla.
  if (!adopted) await getParetoClassification();
});
</script>
