<template>
  <v-chart class="chart" :option="option" autoresize />
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { PieChart, BarChart } from "echarts/charts";
import { GridComponent } from "echarts/components";
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GraphicComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed, ref, watch } from "vue";

// Configurar ECharts con los componentes necesarios
use([
  CanvasRenderer,
  PieChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  BarChart,
  GridComponent,
  GraphicComponent,
]);
const totalValue = computed(() =>
  props.topData
    .reduce((sum, item) => parseFloat(sum) + parseFloat(item.value), 0)
    .toFixed(2)
);
// Definir props
const props = defineProps<{
  topData: Array<{ value: number; name: string }>;
}>();

// Definir la opción del gráfico como un ref para reactividad
const option = computed(() => ({
  // Usar computed para reactividad de la prop
  title: {
    text: "Top 5 expenses",
    left: "center",
    top: "5%",
  },
  legend: {
    orient: "vertical",
    show: false,
    bottom: 10,
    left: "center",
    backgroundColor: "#fff", // Fondo blanco para el card
    borderColor: "#ccc", // Color del borde
    borderWidth: 1, // Grosor del borde
    borderRadius: 8, // Bordes redondeados
    padding: [10, 15], // Espaciado interno (arriba/abajo, izquierda/derecha)
    textStyle: {
      color: "#333", // Color del texto
      fontSize: 12, // Tamaño de la fuente
    },
  },
  series: [
    {
      data: props.topData.sort((a, b) => a.value - b.value),
      type: "pie",
      name: "Access From",
      radius: ["40%", "60%"],
      color: ["#ffc7c7", "#ffa0a0", "#ff7070", "#f83b3b", "#e51d1d"],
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

// Reactividad para actualizar el gráfico si `topData` cambia
</script>

<style scoped>
.chart {
  height: 50vh;
}
</style>
