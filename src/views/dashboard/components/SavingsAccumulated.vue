<template>
  <div class="flex flex-col gap-2 h-full">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <div>
        <h3 class="text-base md:text-lg font-black text-ink tracking-tight">
          Ahorro acumulado
        </h3>
        <p class="text-xs font-semibold text-ink-faint">
          Ingresos − gastos del año
        </p>
      </div>
      <span class="text-sm font-black" :class="finalClass">
        {{ formatCurrency(finalBalance) }}
      </span>
    </div>

    <div v-if="data.length > 0" class="flex-1">
      <v-chart class="chart" :option="option" autoresize />
    </div>

    <div v-else class="flex-1 flex flex-col items-center justify-center gap-2 text-center">
      <v-icon name="hi-search" scale="1.8" class="text-ink-faint" />
      <p class="text-sm text-ink-muted">Sin datos del año.</p>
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
  MarkLineComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed, ref, onMounted, onUnmounted } from "vue";
import { formatCurrency } from "@/utils/formatters";
import { chartTheme, withAlpha } from "@/design/tokens";
import { cumulativeBalance } from "@/utils/dashboard";
import type { IMonthlyPoint } from "@/interfaces/IDashboard";

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, MarkLineComponent]);

const props = defineProps<{
  data: IMonthlyPoint[];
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

const balance = computed(() => cumulativeBalance(props.data));
const finalBalance = computed(() => balance.value[balance.value.length - 1] ?? 0);
const finalClass = computed(() => finalBalance.value < 0
  ? "text-danger"
  : "text-success");

const compact = (value: number) =>
  new Intl.NumberFormat('es-PE', { notation: 'compact', maximumFractionDigits: 1 }).format(value);

const theme = computed(() => chartTheme(isDark.value));

const option = computed(() => ({
  backgroundColor: 'transparent',
  tooltip: {
    trigger: "axis",
    backgroundColor: theme.value.tooltipBg,
    borderColor: theme.value.tooltipBorder,
    textStyle: { color: theme.value.tooltipText },
    padding: [12, 16],
    borderRadius: 12,
    shadowBlur: 10,
    shadowColor: theme.value.shadow,
    valueFormatter: (value: unknown) => formatCurrency(Number(value))
  },
  grid: {
    top: "12%",
    left: "0%",
    right: "2%",
    bottom: "12%",
    containLabel: true
  },
  xAxis: {
    type: "category",
    boundaryGap: false,
    data: props.data.map((point) => point.name.substring(0, 3)),
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: {
      color: theme.value.axis,
      fontSize: 12,
      margin: 16
    }
  },
  yAxis: {
    type: "value",
    splitLine: {
      lineStyle: {
        color: theme.value.grid,
        type: 'dashed'
      }
    },
    axisLabel: {
      color: theme.value.axis,
      fontSize: 11,
      formatter: (value: number) => compact(value)
    }
  },
  series: [
    {
      name: "Ahorro acumulado",
      type: "line",
      data: balance.value,
      smooth: true,
      showSymbol: false,
      lineStyle: { width: 3, color: theme.value.series.green },
      itemStyle: { color: theme.value.series.green },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: withAlpha(theme.value.series.green, 0.22) },
            { offset: 1, color: withAlpha(theme.value.series.green, 0) }
          ]
        }
      },
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { color: theme.value.series.muted, type: 'dashed', opacity: 0.6 },
        label: { show: false },
        data: [{ yAxis: 0 }]
      }
    }
  ]
}));
</script>

<style scoped>
.chart {
  height: 100%;
  width: 100%;
}
</style>
