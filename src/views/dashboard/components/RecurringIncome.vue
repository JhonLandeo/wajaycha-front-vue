<template>
    <div class="flex flex-col gap-2 h-full">
            <h3 class="text-lg font-black text-gray-800 dark:text-neutral-100 tracking-tight text-center">Top ingresos</h3>
    <div class="flex-1 min-h-[250px]">
      <v-chart class="chart" :option="option" autoresize />
    </div>
  </div>
</template>

<script setup lang="ts">
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { PieChart } from "echarts/charts";
import {
  TooltipComponent,
  LegendComponent,
  GraphicComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { computed, ref, onMounted, onUnmounted } from "vue";

use([CanvasRenderer, PieChart, TooltipComponent, LegendComponent, GraphicComponent]);

const props = defineProps<{
  topData: Array<{ value: number; name: string }>;
}>();

const totalValue = computed(() =>
  props.topData
    .reduce((sum, item) => sum + item.value, 0)
    .toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
);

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
  tooltip: {
    trigger: "item",
    backgroundColor: isDark.value ? '#262626' : '#fff',
    borderColor: isDark.value ? '#404040' : '#f3f4f6',
    textStyle: { color: isDark.value ? '#f5f5f5' : '#374151' },
    padding: [12, 16],
    borderRadius: 12,
    formatter: "{b}: <b>S/. {c}</b> ({d}%)"
  },
  series: [
    {
      name: "Ingresos",
      type: "pie",
      radius: ["65%", "85%"],
      center: ["50%", "50%"],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: isDark.value ? '#262626' : '#fff',
        borderWidth: 2
      },
      label: { show: false },
      emphasis: {
        label: {
          show: false
        }
      },
      data: [...props.topData].sort((a, b) => b.value - a.value),
      color: ["#34d399", "#10b981", "#059669", "#047857", "#065f46"]
    },
  ],
  graphic: [
    {
      type: "text",
      left: "center",
      top: "42%",
      style: {
        text: "Total",
        fontSize: 12,
        fontWeight: "500",
        fill: isDark.value ? '#737373' : '#9ca3af',
      },
    },
    {
      type: "text",
      left: "center",
      top: "52%",
      style: {
        text: `S/. ${totalValue.value}`,
        fontSize: 16,
        fontWeight: "900",
        fill: isDark.value ? '#f5f5f5' : '#1f2937',
      },
    }
  ],
}));
</script>

<style scoped>
.chart {
  height: 100%;
  width: 100%;
}
</style>
