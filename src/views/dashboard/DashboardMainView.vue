<template>
  <div class="h-full bg-surface-raised/50 p-3 md:p-4 flex flex-col gap-3 md:gap-4 overflow-y-auto">
    <!-- Compact Header -->
    <Card as="header" padding="none" class="flex-shrink-0 px-5 py-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-1 h-6 bg-action-solid rounded-full"></div>
          <h1 class="text-lg font-black text-ink tracking-tight">Dashboard</h1>
          <span
            v-if="loading"
            class="text-xs font-semibold text-ink-faint"
            role="status"
            aria-live="polite"
          >
            Actualizando…
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <Button
            v-if="!editing"
            variant="outline"
            size="sm"
            @click="startEditing"
          >
            <template #leading>
              <v-icon name="fa-cog" scale="0.8" />
            </template>
            Personalizar
          </Button>
          <template v-else>
            <Button variant="outline" size="sm" @click="layout.reset()">
              Restablecer
            </Button>
            <Button size="sm" @click="editing = false">
              Listo
            </Button>
          </template>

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
          <IconButton
            v-else
            icon="hi-adjustments"
            :label="showFilters ? 'Cerrar filtros del resumen' : 'Abrir filtros del resumen'"
            variant="outline"
            :selected="showFilters"
            :expanded="showFilters"
            @click="showFilters = !showFilters" />
        </div>
      </div>
    </Card>

    <p
      v-if="editing"
      class="rounded-xl border border-action/20 bg-action/5 px-4 py-2 text-xs font-semibold text-action-strong"
    >
      Arrastra las tarjetas desde el asa ⠿ o usa las flechas. Oculta lo que no uses.
    </p>

    <p
      v-if="error"
      class="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2 text-sm font-semibold text-warning"
      role="alert"
      aria-live="polite"
    >
      <v-icon name="hi-exclamation-circle" scale="0.9" />
      {{ error }}
    </p>

    <RecapBanner v-if="!editing" />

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
          :deltaGoodWhen="card.deltaGoodWhen ?? 'up'" />
      </template>
      <template v-else>
        <div
          v-for="slot in 4"
          :key="slot"
          class="h-24 animate-pulse rounded-2xl border border-line-soft bg-surface-hover"
          aria-hidden="true" />
      </template>
    </div>

    <!-- Personalization mode: every widget, including the hidden ones -->
    <draggable
      v-if="editing"
      v-model="layout.order"
      :item-key="itemKey"
      handle=".drag-handle"
      :animation="180"
      ghost-class="opacity-40"
      class="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 pr-1"
    >
      <template #item="{ element: id }">
        <WidgetFrame
          :editing="true"
          :visible="layout.isVisible(id)"
          :title="metaFor(id).title"
          :span-class="metaFor(id).spanClass"
          :min-height="metaFor(id).minHeight"
          @toggle="layout.toggle(id)"
          @move-up="layout.move(id, -1)"
          @move-down="layout.move(id, 1)"
        >
          <DashboardWidgetContent
            :id="id"
            :pareto="pareto"
            :pace="pace"
            :monthly-trend="monthlyTrend"
            :top-data-expense="topDataExpense"
            :top-data-income="topDataIncome"
            :total-income="totalIncome"
            :total-expense="totalExpense" />
        </WidgetFrame>
      </template>
    </draggable>

    <!-- Normal mode: only what the user chose to see, in their order -->
    <div v-else class="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 pr-1">
      <WidgetFrame
        v-for="id in visibleWidgets"
        :key="id"
        :editing="false"
        :visible="true"
        :title="WIDGET_META[id].title"
        :span-class="WIDGET_META[id].spanClass"
        :min-height="WIDGET_META[id].minHeight"
      >
        <DashboardWidgetContent
          :id="id"
          :pareto="pareto"
          :pace="pace"
          :monthly-trend="monthlyTrend"
          :top-data-expense="topDataExpense"
          :top-data-income="topDataIncome"
          :total-income="totalIncome"
          :total-expense="totalExpense" />
      </WidgetFrame>
    </div>

    <!-- Sliding Filter Drawer -->
    <BaseDrawer v-model="showFilters" title="Filtros del resumen">
      <BaseDynamicFilter v-model="filterDashboard" :config="filterConfig" grid-class="grid grid-cols-1 gap-4" />
    </BaseDrawer>
  </div>
</template>

<script setup lang="ts">
import draggable from "vuedraggable";
import WidgetFrame from "@/views/dashboard/components/WidgetFrame.vue";
import DashboardWidgetContent from "@/views/dashboard/components/DashboardWidgetContent.vue";
import CardMovements from "@/views/dashboard/components/CardMovements.vue";
import RecapBanner from "@/views/dashboard/components/RecapBanner.vue";
import BaseDrawer from "@/components/BaseDrawer.vue";
import BaseDynamicFilter from "@/components/BaseDynamicFilter.vue";
import type { FilterItem } from "@/components/BaseDynamicFilter.vue";
import Button from "@/components/Button.vue";
import Card from "@/components/Card.vue";
import IconButton from "@/components/IconButton.vue";

import { useDashboard } from "@/composables/useDashboard";
import { useInlineFilters } from "@/composables/useInlineFilters";
import { useDashboardLayoutStore, type DashboardWidgetId } from "@/stores/dashboardLayout";
import { ref, computed, watch, onMounted } from "vue";

const WIDGET_META: Record<DashboardWidgetId, { title: string; spanClass: string; minHeight: string }> = {
  pareto: { title: "Pareto de gastos", spanClass: "md:col-span-7", minHeight: "min-h-96" },
  pace: { title: "Ritmo del presupuesto", spanClass: "md:col-span-5", minHeight: "min-h-96" },
  savings: { title: "Ahorro acumulado", spanClass: "md:col-span-5", minHeight: "min-h-80" },
  trend: { title: "Tendencia del año", spanClass: "md:col-span-7", minHeight: "min-h-80" },
  movements: { title: "Mayores movimientos", spanClass: "md:col-span-12", minHeight: "min-h-80" }
};

const showFilters = ref(false);
const editing = ref(false);

const layout = useDashboardLayoutStore();
const itemKey = (id: DashboardWidgetId) => id;
const metaFor = (id: DashboardWidgetId) => WIDGET_META[id];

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

const visibleWidgets = computed(() =>
  layout.effectiveOrder.filter((id) => layout.isVisible(id))
);

const startEditing = () => {
  layout.reconcile();
  editing.value = true;
};

onMounted(() => layout.reconcile());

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
