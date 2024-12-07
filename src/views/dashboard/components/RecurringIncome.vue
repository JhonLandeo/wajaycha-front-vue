<template>
  <v-chart class="chart" :option="option" autoresize />
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { PieChart, BarChart } from "echarts/charts";
import { GridComponent } from "echarts/components";
import {
  TitleComponent, // Asegúrate de que TitleComponent esté incluido
  TooltipComponent,
  LegendComponent,
  GraphicComponent,
} from "echarts/components";
import VChart, { THEME_KEY } from "vue-echarts";
import { ref, provide, computed } from "vue";

use([
  CanvasRenderer,
  PieChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  BarChart,
  GridComponent,
  GraphicComponent
]);
const totalValue = computed(() =>
  props.topData
    .reduce((sum, item) => parseFloat(sum) + parseFloat(item.value), 0)
    .toFixed(2)
);
const props = defineProps<{
  topData: Array<{ value: number; name: string }>;
}>();
const option = computed(() => ({
  title: {
    text: "Top 5 incomes", // Título principal del gráfico
    left: "center", // Posición del título (center, left, right)
    top: "5%",
  },

  series: [
    {
      data: props.topData.sort((a, b) => a.value - b.value),
      type: "pie",
      name: "Access From",
      type: "pie",
      radius: ["40%", "60%"],
      color: ["#c0ecaa", "#9fe080", "#76cd4e", "#57b230", "#3f8e22"],
      padAngle: 5,
      itemStyle: {
        borderRadius: 10,
      },
      label: {
        alignTo: "edge",
        formatter: "{name|{b}}\n{time|{d}% ({c} S/.)}",
        minMargin: 5,
        edgeDistance: 10,
        lineHeight: 15,
        rich: {
          time: {
            fontSize: 12,
            color: "#999",
          },
        },
      },
      emphasis: {
        label: {
          show: true,
          fontWeight: "bold",
        },
      },
      labelLine: {
        length: 15,
        length2: 0,
        maxSurfaceAngle: 80,
      },
    },
  ],
  graphic: {
    type: "text",
    left: "center",
    top: "center",
    style: {
      text: `Total\n S/.${totalValue.value}`, // Mostrar el total
      fontSize: 18,
      fontWeight: "bold",
      textAlign: "center",
      textVerticalAlign: "middle",
      fill: "#333", // Color del texto
    },
  },
}));
</script>

<style scoped>
.chart {
  height: 50vh;
}
</style>
