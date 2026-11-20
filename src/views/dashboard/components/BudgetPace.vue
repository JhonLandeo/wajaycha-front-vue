<template>
  <div class="flex flex-col gap-2 h-full">
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <h3 class="text-base md:text-lg font-black text-ink tracking-tight">
          Ritmo del presupuesto
        </h3>
        <p v-if="hasBudget" class="text-xs font-semibold text-ink-muted">
          Gastado {{ spentLabel }} de {{ budgetLabel }}
        </p>
      </div>
      <span class="shrink-0 rounded-lg px-2 py-1 text-2xs font-bold" :class="statusClass">
        {{ statusLabel }}
      </span>
    </div>

    <template v-if="showChart">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-ink-muted">
        <span :class="isOver ? 'text-danger' : ''">
          {{ remainingLabel }}
        </span>
        <span v-if="hasProjection" class="text-ink-faint">
          · Proyección {{ projectedLabel }}
        </span>
      </div>

      <div class="flex-1">
        <v-chart class="chart" :option="option" autoresize />
      </div>

      <p class="text-2xs font-medium text-ink-faint">
        Solo presupuestos mensuales ({{ pace?.category_count ?? 0 }} categorías). Los sobres anuales no se ritman.
      </p>
    </template>

    <div v-else class="flex-1 flex flex-col items-center justify-center gap-2 text-center">
      <v-icon :name="emptyState.icon" scale="1.8" class="text-ink-faint" />
      <p class="max-w-[220px] text-sm text-ink-muted">
        {{ emptyState.message }}
      </p>
      <router-link
        v-if="emptyState.cta"
        :to="{ name: 'pareto' }"
        class="inline-flex min-h-6 items-center px-2 text-xs font-bold text-action-strong hover:underline"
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
import { chartTheme } from "@/design/tokens";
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
      return "bg-danger/10 text-danger";
    case "watch":
      return "bg-warning/10 text-warning";
    case "on_track":
      return "bg-success/10 text-success";
    default:
      return "bg-surface-hover text-ink-muted";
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

  const theme = chartTheme(isDark.value);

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
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.tooltipText },
      padding: [12, 16],
      borderRadius: 12,
      shadowBlur: 10,
      shadowColor: theme.shadow,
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
        color: theme.legend,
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
        color: theme.axis,
        fontSize: 11,
        interval: 4,
        margin: 14
      }
    },
    yAxis: {
      type: "value",
      splitLine: {
        lineStyle: {
          color: theme.grid,
          type: 'dashed'
        }
      },
      axisLabel: {
        color: theme.axis,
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
        lineStyle: { width: 3, color: theme.series.blue },
        itemStyle: { color: theme.series.blue }
      },
      {
        name: "Ritmo ideal",
        type: "line",
        data: ideal,
        smooth: false,
        showSymbol: false,
        lineStyle: { width: 2, color: theme.series.muted, type: 'dashed' },
        itemStyle: { color: theme.series.muted },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: theme.series.rose, type: 'dashed', opacity: 0.6 },
          label: {
            formatter: () => 'Presupuesto',
            position: 'insideEndTop',
            color: theme.series.rose,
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
            lineStyle: { width: 2, color: theme.series.amber, type: 'dashed' },
            itemStyle: { color: theme.series.amber }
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
