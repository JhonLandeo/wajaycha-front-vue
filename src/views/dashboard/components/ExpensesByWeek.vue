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
  MarkLineComponent,
  MarkPointComponent,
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
  LegendComponent,
  GridComponent,
  MarkLineComponent,
  MarkPointComponent,
]);
const props = defineProps<{
  dataWeekly: Array<{
    day: string;
    name_day: string;
    avg_daily_income: number;
    avg_daily_expense: number;
  }>;
}>();
const option = computed(() => ({
  title: {
    text: "Weekly financial summary",
    left: "center",
    top: "5%",
    textStyle: {
      color: "#3f3b3c",
      fontSize: 20,
    },
  },
  legend: {
    data: ["Incomes", "Expenses"],
    show: true,
    top: "10%",
    left: "center",
    orient: "horizontal",
  },
  grid: {
    top: "30%",
    left: "10%",
    right: "10%",
    bottom: "10%",
  },
  xAxis: {
    type: "category",
    data: props.dataWeekly.map((item) => item.name_day),
  },
  yAxis: {
    type: "value",
  },
  series: [
    {
      data: props.dataWeekly.map((item) => item.avg_daily_income),
      type: "bar",
      name: "Incomes",
      itemStyle: {
        color: "#9fe080",
        borderRadius: [20, 20, 0, 0],
      },
      markLine: {
        data: [{ type: "average", name: "AVG" }],
        label: {
          formatter: "{b}: {c}",
        },
      },
      markPoint: {
        data: props.dataWeekly.map((item, index) => ({
          coord: [index, item.avg_daily_income],
          value: item.avg_daily_income,
          name: item.name_day,
        })),
        symbol: "pin",
        symbolSize: 60,
        label: {
          show: true,
          color: "#fff",
        },
      },
    },
    {
      data: props.dataWeekly.map((item) => item.avg_daily_expense),
      type: "bar",
      name: "Expenses",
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
        data: props.dataWeekly.map((item, index) => ({
          coord: [index, item.avg_daily_expense], // Especifica la coordenada [índice, valor]
          value: item.avg_daily_expense, // Valor que se mostrará en la etiqueta
          name: item.name_day, // Nombre del punto
        })),
        symbol: "pin", // Forma del punto
        symbolSize: 60, // Tamaño del punto
        label: {
          show: true, // Mostrar etiquetas
          color: "#fff", // Color del texto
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
