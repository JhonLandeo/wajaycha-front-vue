<template>
  <div class="flex flex-col gap-2 h-full">
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <h3 class="text-base md:text-lg font-black text-gray-800 dark:text-neutral-100 tracking-tight">
          Ritmo del presupuesto
        </h3>
        <p v-if="hasBudget" class="text-xs font-semibold text-gray-500 dark:text-neutral-400">
          Gastado {{ spentLabel }} de {{ budgetLabel }}
        </p>
      </div>
      <span class="shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold" :class="statusClass">
        {{ statusLabel }}
      </span>
    </div>

    <template v-if="showChart">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-gray-500 dark:text-neutral-400">
        <span :class="isOver ? 'text-rose-500 dark:text-rose-400' : ''">
          {{ remainingLabel }}
        </span>
        <span v-if="hasProjection" class="text-gray-400 dark:text-neutral-500">
          · Proyección {{ projectedLabel }}
        </span>
      </div>

      <div class="flex-1">
        <v-chart class="chart" :option="option" autoresize />
      </div>

      <p class="text-[11px] font-medium text-gray-400 dark:text-neutral-500">
        Solo presupuestos mensuales ({{ pace?.category_count ?? 0 }} categorías). Los sobres anuales no se ritman.
      </p>
    </template>

    <div v-else class="flex-1 flex flex-col items-center justify-center gap-2 text-center">
      <v-icon :name="emptyState.icon" scale="1.8" class="text-gray-300 dark:text-neutral-600" />
      <p class="max-w-[220px] text-sm text-gray-500 dark:text-neutral-400">
        {{ emptyState.message }}
      </p>
      <router-link
        v-if="emptyState.cta"
        :to="{ name: 'pareto' }"
        class="inline-flex min-h-[24px] items-center px-2 text-xs font-bold text-primary hover:underline"
      >
        Configurar presupuestos
      </router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { LineChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed, ref, onMounted, onUnmounted } from "vue";
import { formatCurrency } from "@/utils/formatters";
import type { IBudgetPace } from "@/interfaces/IDashboard";

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent, MarkLineComponent]);

const props = defineProps<{
  pace: IBudgetPace | null;
}>();

const isDark = ref(false);
const updateTheme = () => {
  isDark.value = document.documentElement.classList.contains('dark');
};

onMounted(() => {
  updateTheme();
  const observer = new MutationObserver(updateTheme);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  onUnmounted(() => observer.disconnect());
});

const STATUS_LABELS: Record<IBudgetPace["status"], string> = {
  on_track: "En ritmo",
  watch: "Ritmo alto",
  over: "Excedido",
  no_budget: "Sin presupuesto",
  no_data: "Sin datos",
};

const statusLabel = computed(() => props.pace ? STATUS_LABELS[props.pace.status] : STATUS_LABELS.no_data);

const statusClass = computed(() => {
  switch (props.pace?.status) {
    case "over":
      return "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300";
    case "watch":
      return "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300";
    case "on_track":
      return "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300";
    default:
      return "bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400";
  }
});

const hasBudget = computed(() => (props.pace?.monthly_budget ?? 0) > 0);
const showChart = computed(() => hasBudget.value && props.pace !== null
  && ["on_track", "watch", "over"].includes(props.pace.status));
const hasProjection = computed(() => props.pace?.projected !== null && props.pace?.projected !== undefined);
const isOver = computed(() => (props.pace?.remaining ?? 0) < 0);
const spentLabel = computed(() => formatCurrency(props.pace?.spent ?? 0));
const budgetLabel = computed(() => formatCurrency(props.pace?.monthly_budget ?? 0));
const projectedLabel = computed(() => formatCurrency(props.pace?.projected ?? 0));

const remainingLabel = computed(() => {
  if (!props.pace) return "";
  const amount = Math.abs(props.pace.remaining);

  return props.pace.remaining < 0
    ? `Excedido por ${formatCurrency(amount)}`
    : `Quedan ${formatCurrency(amount)}`;
});

const emptyState = computed(() => {
  if (!props.pace) {
    return {
      icon: "hi-adjustments",
      message: "Elige un mes para ver cómo va contra tu presupuesto.",
      cta: false
    };
  }

  if (props.pace.status === "no_budget") {
    return {
      icon: "hi-adjustments",
      message: "No hay presupuestos mensuales configurados.",
      cta: true
    };
  }

  return {
    icon: "hi-search",
    message: "Este mes todavía no empieza, así que no hay ritmo que medir.",
    cta: false
  };
});

const option = computed(() => {
  const pace = props.pace;
  if (!pace) return {};

  const days = Array.from({ length: pace.days_in_month }, (_, index) => String(index + 1));

  const actual = (() => {
    const byDay = new Map(pace.daily.map((point) => [point.day, point.cumulative]));
    return Array.from({ length: pace.days_in_month }, (_, index) => byDay.get(index + 1) ?? null);
  })();

  const ideal = Array.from({ length: pace.days_in_month }, (_, index) =>
    Number(((pace.monthly_budget * (index + 1)) / pace.days_in_month).toFixed(2))
  );

  const projection = (() => {
    if (pace.projected === null || !pace.is_current_month) return [];
    if (pace.days_elapsed >= pace.days_in_month) return [];

    const startSpent = pace.daily[pace.daily.length - 1]?.cumulative ?? 0;

    return Array.from({ length: pace.days_in_month }, (_, index) => {
      const day = index + 1;
      if (day < pace.days_elapsed) return null;
      if (day === pace.days_elapsed) return startSpent;

      const progress = (day - pace.days_elapsed) / (pace.days_in_month - pace.days_elapsed);
      return Number((startSpent + (pace.projected! - startSpent) * progress).toFixed(2));
    });
  })();

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: "axis",
      backgroundColor: isDark.value ? '#262626' : '#fff',
      borderColor: isDark.value ? '#404040' : '#f3f4f6',
      textStyle: { color: isDark.value ? '#f5f5f5' : '#374151' },
      padding: [12, 16],
      borderRadius: 12,
      shadowBlur: 10,
      shadowColor: 'rgba(0,0,0,0.1)',
      valueFormatter: (value: unknown) => value === null || value === undefined
        ? '—'
        : formatCurrency(Number(value))
    },
    legend: {
      show: true,
      bottom: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 18,
      textStyle: {
        color: isDark.value ? '#a3a3a3' : '#6b7280',
        fontSize: 11,
        fontWeight: 500
      }
    },
    grid: {
      top: "12%",
      left: "0%",
      right: "2%",
      bottom: "18%",
      containLabel: true
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: days,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: {
        color: isDark.value ? '#737373' : '#9ca3af',
        fontSize: 11,
        interval: 4,
        margin: 14
      }
    },
    yAxis: {
      type: "value",
      splitLine: {
        lineStyle: {
          color: isDark.value ? '#262626' : '#f3f4f6',
          type: 'dashed'
        }
      },
      axisLabel: {
        color: isDark.value ? '#737373' : '#9ca3af',
        fontSize: 11,
        formatter: (value: number) => new Intl.NumberFormat('es-PE', {
          notation: 'compact',
          maximumFractionDigits: 1
        }).format(value)
      }
    },
    series: [
      {
        name: "Gasto real",
        type: "line",
        data: actual,
        smooth: false,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 3, color: '#3b82f6' },
        itemStyle: { color: '#3b82f6' }
      },
      {
        name: "Ritmo ideal",
        type: "line",
        data: ideal,
        smooth: false,
        showSymbol: false,
        lineStyle: { width: 2, color: '#9ca3af', type: 'dashed' },
        itemStyle: { color: '#9ca3af' },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#f43f5e', type: 'dashed', opacity: 0.6 },
          label: {
            formatter: () => 'Presupuesto',
            position: 'insideEndTop',
            color: '#f43f5e',
            fontSize: 10,
            fontWeight: 700
          },
          data: [{ yAxis: pace.monthly_budget }]
        }
      },
      ...(projection.length > 0
        ? [{
            name: "Proyección",
            type: "line",
            data: projection,
            smooth: false,
            showSymbol: false,
            connectNulls: false,
            lineStyle: { width: 2, color: '#f59e0b', type: 'dashed' },
            itemStyle: { color: '#f59e0b' }
          }]
        : [])
    ]
  };
});
</script>

<style scoped>
.chart {
  height: 100%;
  width: 100%;
}
</style>
