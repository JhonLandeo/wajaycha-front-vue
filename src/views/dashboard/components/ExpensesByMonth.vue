<template>
  <v-chart class="chart" :option="option" autoresize />
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { BarChart } from "echarts/charts"; // Gráfico de barras para visualización mensual
import { GridComponent } from "echarts/components";
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { ref, computed } from "vue";

use([
  CanvasRenderer,
  BarChart, // Usamos BarChart para un gráfico de barras
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
]);

const props = defineProps({
  dataMonthly: {
    type: Array,
    required: true,
  },
});

const option = computed(() => ({
  title: {
    text: "Monthly financial summary",
    left: "center",
    left: "center",
    top: "5%",
    textStyle: {
      color: "#3f3b3c",
      fontSize: 20,
    },
  },
  legend: {
    data: ["incomes per month", "expenses per month"],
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
    data: props.dataMonthly.map((item) => item.name_month), // Meses del año
  },
  yAxis: {
    type: "value",
  },
  series: [
    {
      name: "incomes per month",
      data: props.dataMonthly.map((item) => item.avg_monthly_income), // Datos de ejemplo para cada mes
      type: "bar", // Gráfico de barras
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
        data: props.dataMonthly.map((item, index) => ({
          coord: [index, item.avg_monthly_income],
          value: item.avg_monthly_income,
          name: item.name_month,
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
      name: "expenses per month",
      data: props.dataMonthly.map((item) => item.avg_monthly_expense), // Datos de ejemplo para cada mes
      type: "bar", // Gráfico de barras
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
        data: props.dataMonthly.map((item, index) => ({
          coord: [index, item.avg_monthly_expense],
          value: item.avg_monthly_expense,
          name: item.name_month,
        })),
        symbol: "pin",
        symbolSize: 60,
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
