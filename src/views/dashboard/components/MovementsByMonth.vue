<template>
  <div class="flex justify-end">
    <label
      class=" shadow-two relative inline-flex cursor-pointer select-none items-center justify-center rounded-md bg-white p-1">
      <input type="checkbox" class="sr-only" @change="handleCheckboxChange" />
      <span class=" flex items-center space-x-[6px] rounded py-2 px-[18px] text-sm font-medium"
        :class="isChecked ? 'bg-black text-white' : 'bg-gray-200 text-gray-800'">

        Cantidad
      </span>
      <span class=" flex items-center space-x-[6px] rounded py-2 px-[18px] text-sm font-medium"
        :class="!isChecked ? 'bg-black text-white' : 'bg-gray-200 text-gray-800'">

        Monto
      </span>
    </label>
  </div>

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
import { computed } from "vue";
import type { IByMonth } from "@/interfaces/IDashboard";

use([
  CanvasRenderer,
  BarChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
]);

const model = defineModel('isChecked', {
  type: Boolean,
  default: false
});

const handleCheckboxChange = () => {
  model.value = !model.value;
};

const props = defineProps<{
  dataMonthly: IByMonth[]; // Define que es un array de IByMonth
}>();

const option = computed(() => ({
  title: {
    text: "Resumen mensual",
    left: "center",
    top: "5%",
    textStyle: {
      color: "#3f3b3c",
      fontSize: 20,
    },
  },
  legend: {
    data: ["Ingresos", "Gastos"],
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
    data: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
    axisLabel: {
      color: "#3f3b3c",
      fontSize: 15,
      show: true,
      interval: 0, 
    },
  },
  yAxis: {
    type: "value",
  },
  series: [
    {
      name: "Ingresos",
      data: props.dataMonthly.map((item) => !model.value ? item.sum_monthly_income : item.count_monthly_income), // Datos de ejemplo para cada mes
      type: "bar",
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
          coord: [index, !model.value ? item.sum_monthly_income : item.count_monthly_income],
          value: !model.value ? item.sum_monthly_income : item.count_monthly_income,
          name: item.name_month,
        })),
        symbol: "pin",
        symbolSize: 85,
        label: {
          show: true,
          color: "#fff",
        },
      },
    },
    {
      name: "Gastos",
      data: props.dataMonthly.map((item) => !model.value ? item.sum_monthly_expense : item.count_monthly_expense), // Datos de ejemplo para cada mes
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
          coord: [index, !model.value ? item.sum_monthly_expense : item.count_monthly_expense],
          value: !model.value ? item.sum_monthly_expense : item.count_monthly_expense,
          name: item.name_month,
        })),
        symbol: "pin",
        symbolSize: 85,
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
