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
import { computed } from "vue";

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
    .reduce((sum, item) => sum + item.value, 0)
    .toFixed(2)
);
const props = defineProps<{
  topData: Array<{ value: number; name: string }>;
}>();

const option = computed(() => ({
  title: {
    text: "Top 5 gastos",
    left: "center",
    top: "5%",
  },
  tooltip: {
    show: true,
    trigger: "item",
    formatter: "{a} <br/>{b} :S/. {c} ({d}%)",
  },
  legend: {
    orient: "vertical",
    show: false,
    bottom: 10,
    left: "center",
    backgroundColor: "#fff",
    borderColor: "#ccc",
    borderWidth: 1,
    borderRadius: 8,
    padding: [10, 15],
    textStyle: {
      color: "#333",
      fontSize: 12,
    },
  },
  series: [
    {
      data: [...props.topData].sort((a, b) => a.value - b.value),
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
      text: `Total\n S/.${totalValue.value}`,
      fontSize: 18,
      fontWeight: "bold",
      textAlign: "center",
      textVerticalAlign: "middle",
      fill: "#333",
    },
  },
}));

</script>

<style scoped>
.chart {
  height: 50vh;
}
</style>
