<template>
  <v-chart class="chart" :option="option" autoresize />
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { LineChart } from "echarts/charts";
import { GridComponent } from "echarts/components";
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed } from "vue";

use([
  CanvasRenderer,
  LineChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  MarkLineComponent,
  MarkPointComponent,
]);

const props = defineProps<{
  dataHourly: Array<{
    hour: string;
    avg_daily_income: number;
    avg_daily_expense: number;
  }>;
}>();

// Define `option` como un `computed` reactivo
const option = computed(() => ({
  title: {
    text: "Hourly financial summary",
    left: "center",
    top: "5%",
    textStyle: {
      color: "#3f3b3c",
      fontSize: 20,
    },
  },
  legend: {
    data: ["Incomes average", "Expenses average"],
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
  tooltip: {
    trigger: "axis",
  },
  xAxis: {
    type: "category",
    data: props.dataHourly.map((item) => item.hour),
    boundaryGap: false,
  },
  yAxis: {
    type: "value",
  },
  series: [
    {
      name: "Incomes average",
      data: props.dataHourly.map((item) => item.avg_daily_income),
      type: "line",
      smooth: true,
      itemStyle: {
        color: "#9fe080",
      },
      markLine: {
        data: [{ type: "average", name: "AVG" }],
        label: {
          formatter: "{b}: {c}",
        },
      },
      markPoint: {
        data: [
          { type: "max", name: "Máximo" },
          { type: "min", name: "Mínimo" },
        ],
        symbol: "pin",
        symbolSize: 60,
        label: {
          show: true,
          color: "#fff",
        },
      },
    },
    {
      name: "Expenses average",
      data: props.dataHourly.map((item) => item.avg_daily_expense),
      type: "line",
      smooth: true,
      itemStyle: {
        color: "#ff7070",
      },
      markLine: {
        data: [{ type: "average", name: "AVG" }],
        label: {
          formatter: "{b}: {c}",
        },
      },
      markPoint: {
        data: [
          { type: "max", name: "Máximo" },
          { type: "min", name: "Mínimo" },
        ],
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
