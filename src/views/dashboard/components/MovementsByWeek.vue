<template>
  <div class="flex justify-end">
    <label
      class=" shadow-two relative inline-flex cursor-pointer select-none items-center justify-center rounded-md bg-white p-1">
      <input type="checkbox" class="sr-only" @change="handleCheckboxChange" />
      <span class=" flex items-center space-x-[6px] rounded py-2 px-[18px] text-sm font-medium"
        :class="isCheckedWeekly ? 'bg-black text-white' : 'bg-gray-200 text-gray-800'">

        Cantidad
      </span>
      <span class=" flex items-center space-x-[6px] rounded py-2 px-[18px] text-sm font-medium"
        :class="!isCheckedWeekly ? 'bg-black text-white' : 'bg-gray-200 text-gray-800'">

        Monto
      </span>
    </label>
  </div>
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
  MarkLineComponent,
  MarkPointComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed } from "vue";
import type { IByWeek } from "../interfaces/IByWeek";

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
  dataWeekly: IByWeek[];
}>();
const option = computed(() => ({
  title: {
    text: "Resumen semanal",
    left: "center",
    top: "5%",
    textStyle: {
      color: "#3f3b3c",
      fontSize: 20,
    },
  },
  tooltip: {
    trigger: "axis",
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
  xAxis: {
    type: "category",
    data: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
    axisLabel: {
      color: "#3f3b3c",
      fontSize: 14,
      show: true,
    },
  },
  yAxis: {
    type: "value",
  },
  series: [
    {
      data: props.dataWeekly.map((item) => !model.value ? item.sum_weekly_income : item.count_weekly_income),
      type: "bar",
      name: "Ingresos",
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
          coord: [index, !model.value ? item.sum_weekly_income : item.count_weekly_income],
          value: !model.value ? item.sum_weekly_income : item.count_weekly_income,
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
      data: props.dataWeekly.map((item) => !model.value ? item.sum_weekly_expense : item.count_weekly_expense),
      type: "bar",
      name: "Gastos",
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
          coord: [index, !model.value ? item.sum_weekly_expense : item.count_weekly_expense],
          value: !model.value ? item.sum_weekly_expense : item.count_weekly_expense,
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
  ],
}));

const model = defineModel('isCheckedWeekly', {
  type: Boolean,
  default: false
});

const handleCheckboxChange = () => {
  model.value = !model.value;
};
</script>

<style scoped>
.chart {
  height: 50vh;
}
</style>
