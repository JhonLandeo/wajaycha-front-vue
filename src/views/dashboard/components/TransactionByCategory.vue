<template>
  <div class="flex flex-col gap-6 h-full">
    <!--
      `flex-wrap`: el título y el toggle suman unos 290 px y la tarjeta ofrece
      296 en un teléfono. Sin envolver, `justify-between` los empuja uno sobre
      otro en vez de bajarlos de línea.
    -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-base md:text-lg font-black text-gray-800 dark:text-neutral-100 tracking-tight">Transacciones por categoría</h3>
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
import { DataZoomComponent, GridComponent } from "echarts/components";
import {
  TooltipComponent,
  LegendComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed, ref, onMounted, onUnmounted } from "vue";
import type { IDashboardCategory } from "@/interfaces/IDashboard";

use([
  CanvasRenderer,
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent
]);

const props = defineProps<{
  data: IDashboardCategory[];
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

const option = computed(() => ({
  backgroundColor: 'transparent',
  dataZoom: [
    {
      type: 'inside',
      start: 0,
      end: Math.min((8 / props.data.length) * 100, 100),
    },
    {
      type: 'slider',
      show: props.data.length > 8,
      start: 0,
      end: Math.min((8 / props.data.length) * 100, 100),
      bottom: 10,
      height: 20,
      borderColor: 'transparent',
      fillerColor: 'rgba(59, 130, 246, 0.1)',
      handleSize: '0%',
      showDetail: false
    }
  ],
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
  grid: {
    top: "10%",
    left: "0%",
    right: "0%",
    bottom: props.data.length > 8 ? "20%" : "15%",
    containLabel: true
  },
  xAxis: {
    type: "category",
    data: props.data.map((item) => item.name),
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: {
      color: isDark.value ? '#737373' : '#9ca3af',
      fontSize: 11,
      /**
       * Sin `interval: 0`.
       *
       * Ese valor obliga a dibujar TODAS las etiquetas pase lo que pase. Con
       * ocho barras truncadas a ocho caracteres son unos 400 px de texto, y en
       * un teléfono el eje mide 320: echarts las dibujaba igual, encimadas, y
       * el resultado no era una etiqueta apretada sino una mancha.
       *
       * El valor por defecto es `'auto'`, que oculta las que se solaparían. En
       * escritorio entran las ocho y no cambia nada; en un teléfono se saltea
       * las que no entran, que es una etiqueta menos en vez de ninguna legible.
       */
      formatter: (value: string) => {
        return value.length > 8 ? value.substring(0, 8) + '..' : value;
      },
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
      name: "Monto total",
      data: props.data.map((item) => item.total),
      type: "bar",
      barWidth: 16,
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
        itemStyle: {
          color: '#2563eb'
        }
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
