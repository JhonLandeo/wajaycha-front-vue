<template>
  <v-chart class="chart" :option="option" autoresize />
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { BarChart } from "echarts/charts"; // Gráfico de barras para visualización mensual
import { DataZoomComponent, GridComponent, ToolboxComponent } from "echarts/components";
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed } from "vue";
import type { ISubCategory } from "../interfaces/ISubcategory";

use([
  CanvasRenderer,
  BarChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  ToolboxComponent,
  DataZoomComponent
]);

const props = defineProps<{
  data: ISubCategory[]; // Define que es un array de IByMonth
}>();

const option = computed(() => ({

  dataZoom: [
    {
      type: 'inside',
      start: 0, // Inicio en 0%
      end: Math.min((6 / props.data.length) * 100, 100), // Muestra 8 elementos o menos si hay menos datos
    },
    {
      type: 'slider',
      start: 0,
      end: Math.min((8 / props.data.length) * 100, 100),
    }
  ],
  title: {
    text: "Transacciones por categoría",
    left: "center",
    top: "5%",
    textStyle: {
      color: "#3f3b3c",
      fontSize: 20,
    },
  },
  legend: {
    data: ["Monto total", "Cantidad de transactions"],
    show: true,
    top: "10%",
    left: "center",
    orient: "horizontal",
  },
  grid: {
    top: "30%",
    left: "10%",
    right: "10%",
    bottom: "15%",
  },
  tooltip: {
    trigger: "axis",
  },
  xAxis: {
    type: "category",
    data: props.data.map((item) => item.name),
    axisLabel: {
      // rotate: 10,
      interval: 0,
      color: "#3f3b3c",
      fontSize: 14,
      formatter: (value: string) => {
        return value.length > 10 ? value.substring(0, 10) + "..." : value;
      },
      show: true,
    },


  },
  yAxis: {
    type: "value",
  },
  series: [
    {
      name: "Monto total",
      data: props.data.map((item) => item.total), // Datos de ejemplo para cada mes
      type: "bar",
      // large: true,
      itemStyle: {
        color: "#ff7070",
        borderRadius: [20, 20, 0, 0],
      },
      markLine: {
        data: [{ type: "average", name: "AVG" }],
        label: {
          formatter: "{b}: {c}",
        },
      },
      markPoint: {
        data: props.data.map((item, index) => ({
          coord: [index, item.total],
          value: item.total,
          name: item.name,
        })),
        symbol: "pin",
        symbolSize: 90,
        label: {
          show: true,
          color: "#fff",
        },
      },
    },

  ],
}));
</script>

<style scoped>
.chart {
  height: 50vh;
}
</style>
