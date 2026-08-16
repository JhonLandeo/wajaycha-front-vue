<template>
  <div class="flex flex-col gap-2 h-full">
    <!--
      `flex-wrap`: el título y el toggle suman unos 290 px y la tarjeta ofrece
      296 en un teléfono. Sin envolver, `justify-between` los empuja uno sobre
      otro en vez de bajarlos de línea.
    -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-base md:text-lg font-black text-gray-800 dark:text-neutral-100 tracking-tight">Resumen mensual</h3>
      <div class="inline-flex p-1 bg-gray-100 dark:bg-neutral-900 rounded-xl">
        <button v-for="option in toggleOptions" :key="option.label" @click="model = option.value" :class="[
          model === option.value
            ? 'bg-white dark:bg-neutral-800 text-primary shadow-sm'
            : 'text-gray-500 hover:text-gray-700 dark:hover:text-neutral-300'
        ]" class="px-4 py-1.5 text-xs font-bold rounded-lg transition-all duration-300">
          {{ option.label }}
        </button>
      </div>
    </div>
    <div class="flex-1">
      <v-chart class="chart" :option="option" autoresize />
    </div>
  </div>
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { BarChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed, ref, onMounted, onUnmounted } from "vue";
import type { IByMonth } from "@/interfaces/IDashboard";

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent, LegendComponent]);

const model = defineModel('isChecked', {
  type: Boolean,
  default: false
});

const props = defineProps<{
  dataMonthly: IByMonth[];
}>();

const toggleOptions = [
  { label: 'Monto', value: false },
  { label: 'Cantidad', value: true }
];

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
    shadowColor: 'rgba(0,0,0,0.1)'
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
    top: "10%",
    left: "0%",
    right: "0%",
    bottom: "15%",
    containLabel: true
  },
  xAxis: {
    type: "category",
    data: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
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
      fontSize: 12
    }
  },
  series: [
    {
      name: "Ingresos",
      data: props.dataMonthly.map((item) => !model.value ? item.sum_monthly_income : item.count_monthly_income),
      type: "bar",
      barWidth: 12,
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#10b981' },
            { offset: 1, color: '#34d399' }
          ]
        },
        borderRadius: [6, 6, 0, 0]
      }
    },
    {
      name: "Gastos",
      data: props.dataMonthly.map((item) => !model.value ? item.sum_monthly_expense : item.count_monthly_expense),
      type: "bar",
      barWidth: 12,
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#ef4444' },
            { offset: 1, color: '#f87171' }
          ]
        },
        borderRadius: [6, 6, 0, 0]
      }
    },
  ],
}));
</script>

<style scoped>
.chart {
  height: 100%;
  width: 100%;
}
</style>
