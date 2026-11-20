<template>
  <div class="flex flex-col gap-2 h-full">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 class="text-base md:text-lg font-black text-ink tracking-tight">
        Pareto de gastos por categoría
      </h3>
      <span class="text-xs font-bold text-ink-faint">
        Total {{ formatCurrency(total) }}
      </span>
    </div>

    <p v-if="categoryCount > 0" class="text-xs font-semibold text-ink-muted">
      <span class="text-action-strong">{{ categoriesFor80 }} de {{ categoryCount }}</span>
      categorías concentran el 80% del gasto
    </p>

    <div v-if="points.length > 0" class="flex-1">
      <v-chart class="chart" :option="option" autoresize />
    </div>

    <div v-else class="flex-1 flex flex-col items-center justify-center gap-2 text-center">
      <v-icon name="hi-search" scale="1.8" class="text-ink-faint" />
      <p class="text-sm text-ink-muted">Sin gastos categorizados en el periodo.</p>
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
import { chartTheme } from "@/design/tokens";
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
    formatter: tooltipFormatter
  },
  legend: {
    show: true,
    bottom: 0,
    itemWidth: 10,
    itemHeight: 10,
    itemGap: 24,
    textStyle: {
      color: theme.value.legend,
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
      color: theme.value.axis,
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
          color: theme.value.grid,
          type: 'dashed'
        }
      },
      axisLabel: {
        color: theme.value.axis,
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
        color: theme.value.axis,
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
            { offset: 0, color: theme.value.series.blue },
            { offset: 1, color: theme.value.series.blueLight }
          ]
        },
        borderRadius: [8, 8, 0, 0]
      },
      emphasis: {
        itemStyle: { color: theme.value.series.blueDark }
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
      lineStyle: { width: 2, color: theme.value.series.amber },
      itemStyle: { color: theme.value.series.amber },
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { color: theme.value.series.amber, type: 'dashed', opacity: 0.6 },
        label: {
          formatter: () => '80%',
          position: 'insideEndTop',
          color: theme.value.series.amber,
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
