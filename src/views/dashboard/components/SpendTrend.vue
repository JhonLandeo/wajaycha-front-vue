<template>
  <div class="flex flex-col gap-2 h-full">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 class="text-base md:text-lg font-black text-gray-800 dark:text-neutral-100 tracking-tight">
        Tendencia del año
      </h3>
      <span class="text-xs font-semibold text-gray-400 dark:text-neutral-500">
        Ingresos y gastos por mes
      </span>
    </div>

    <div class="flex-1">
      <v-chart class="chart" :option="option" autoresize />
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
} from "echarts/components";
import VChart from "vue-echarts";
import { computed, ref, onMounted, onUnmounted } from "vue";
import { formatCurrency } from "@/utils/formatters";
import type { IMonthlyPoint } from "@/interfaces/IDashboard";

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent]);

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

const compact = (value: number) =>
  new Intl.NumberFormat('es-PE', { notation: 'compact', maximumFractionDigits: 1 }).format(value);

const option = computed(() => ({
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
    valueFormatter: (value: unknown) => formatCurrency(Number(value))
  },
  legend: {
    show: true,
    bottom: 0,
    itemWidth: 10,
    itemHeight: 10,
    itemGap: 24,
    textStyle: {
      color: isDark.value ? '#a3a3a3' : '#6b7280',
      fontSize: 12,
      fontWeight: 500
    }
  },
  grid: {
    top: "12%",
    left: "0%",
    right: "2%",
    bottom: "16%",
    containLabel: true
  },
  xAxis: {
    type: "category",
    boundaryGap: false,
    data: props.data.map((point) => point.name.substring(0, 3)),
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: {
      color: isDark.value ? '#737373' : '#9ca3af',
      fontSize: 12,
      margin: 16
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
      fontSize: 12,
      formatter: (value: number) => compact(value)
    }
  },
  series: [
    {
      name: "Gastos",
      type: "line",
      data: props.data.map((point) => point.expense),
      smooth: true,
      showSymbol: false,
      lineStyle: { width: 3, color: '#ef4444' },
      itemStyle: { color: '#ef4444' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(239, 68, 68, 0.18)' },
            { offset: 1, color: 'rgba(239, 68, 68, 0)' }
          ]
        }
      }
    },
    {
      name: "Ingresos",
      type: "line",
      data: props.data.map((point) => point.income),
      smooth: true,
      showSymbol: false,
      lineStyle: { width: 3, color: '#10b981' },
      itemStyle: { color: '#10b981' }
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
