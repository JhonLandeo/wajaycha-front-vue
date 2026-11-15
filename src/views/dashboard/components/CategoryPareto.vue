<template>
  <div class="flex flex-col gap-2 h-full">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 class="text-base md:text-lg font-black text-gray-800 dark:text-neutral-100 tracking-tight">
        Pareto de gastos por categoría
      </h3>
      <span class="text-xs font-bold text-gray-400 dark:text-neutral-500">
        Total {{ formatCurrency(total) }}
      </span>
    </div>

    <p v-if="categoryCount > 0" class="text-xs font-semibold text-gray-500 dark:text-neutral-400">
      <span class="text-primary">{{ categoriesFor80 }} de {{ categoryCount }}</span>
      categorías concentran el 80% del gasto
    </p>

    <div v-if="points.length > 0" class="flex-1">
      <v-chart class="chart" :option="option" autoresize />
    </div>

    <div v-else class="flex-1 flex flex-col items-center justify-center gap-2 text-center">
      <v-icon name="hi-search" scale="1.8" class="text-gray-300 dark:text-neutral-600" />
      <p class="text-sm text-gray-500 dark:text-neutral-400">Sin gastos categorizados en el periodo.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { BarChart, LineChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed, ref, onMounted, onUnmounted } from "vue";
import { formatCurrency } from "@/utils/formatters";
import type { ParetoPoint } from "@/interfaces/IDashboard";

use([CanvasRenderer, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, MarkLineComponent]);

const props = defineProps<{
  points: ParetoPoint[];
  total: number;
  categoriesFor80: number;
  categoryCount: number;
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

interface TooltipItem {
  dataIndex: number;
}

const tooltipFormatter = (params: unknown): string => {
  if (!Array.isArray(params)) return '';

  const first = (params as TooltipItem[])[0];
  if (!first) return '';

  const point = props.points[first.dataIndex];
  if (!point) return '';

  return [
    `<div style="font-weight:700;margin-bottom:4px">${point.name}</div>`,
    `<div>Gasto: <b>${formatCurrency(point.total)}</b></div>`,
    `<div>Del total: <b>${point.share.toFixed(1)}%</b></div>`,
    `<div>Acumulado: <b>${point.cumulative.toFixed(1)}%</b></div>`,
  ].join('');
};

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
    formatter: tooltipFormatter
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
    right: "4%",
    bottom: "16%",
    containLabel: true
  },
  xAxis: {
    type: "category",
    data: props.points.map((point) => point.name),
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: {
      color: isDark.value ? '#737373' : '#9ca3af',
      fontSize: 11,
      formatter: (value: string) => (value.length > 10 ? `${value.substring(0, 10)}..` : value),
      margin: 16
    }
  },
  yAxis: [
    {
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
    {
      type: "value",
      min: 0,
      max: 100,
      splitLine: { show: false },
      axisLabel: {
        color: isDark.value ? '#737373' : '#9ca3af',
        fontSize: 12,
        formatter: '{value}%'
      }
    }
  ],
  series: [
    {
      name: "Gasto",
      type: "bar",
      data: props.points.map((point) => point.total),
      barWidth: 24,
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#3b82f6' },
            { offset: 1, color: '#60a5fa' }
          ]
        },
        borderRadius: [8, 8, 0, 0]
      },
      emphasis: {
        itemStyle: { color: '#2563eb' }
      }
    },
    {
      name: "% acumulado",
      type: "line",
      yAxisIndex: 1,
      data: props.points.map((point) => Number(point.cumulative.toFixed(1))),
      smooth: false,
      symbol: 'circle',
      symbolSize: 7,
      lineStyle: { width: 2, color: '#f59e0b' },
      itemStyle: { color: '#f59e0b' },
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { color: '#f59e0b', type: 'dashed', opacity: 0.6 },
        label: {
          formatter: () => '80%',
          position: 'insideEndTop',
          color: '#f59e0b',
          fontSize: 10,
          fontWeight: 700
        },
        data: [{ yAxis: 80 }]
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
