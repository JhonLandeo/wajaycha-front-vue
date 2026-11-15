<template>
  <div
    class="card relative overflow-hidden group p-3 sm:p-4 hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500 hover:-translate-y-1"
  >
    <!-- Background Decorator: kept fully inside the card so a two-column phone
         layout cannot push its box past the viewport, clipped or not. -->
    <div
      class="absolute right-0 -top-4 w-24 h-24 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"
      :class="accentColor"
    ></div>

    <div class="flex items-center gap-3 relative z-10 h-full">
      <!-- Icon with Gradient -->
      <div
        :class="[gradientClass, 'w-9 h-9 rounded-xl flex items-center justify-center shadow-lg shadow-current/20 shrink-0 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3']"
      >
        <v-icon v-if="typeTransaction === 'income'" scale="1.2" fill="white" name="gi-receive-money" />
        <v-icon v-else-if="typeTransaction === 'expense'" scale="1.2" fill="white" name="gi-pay-money" />
        <v-icon v-else-if="typeTransaction === 'savings'" scale="1.2" fill="white" name="md-savings-outlined" />
        <v-icon v-else scale="1.2" fill="white" name="md-balance" />
      </div>

      <div class="flex flex-col flex-1 min-w-0">
        <span class="text-[10px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest leading-none mb-1">
          {{ title }}
        </span>
        <div class="flex items-baseline gap-1">
          <span v-if="unit !== 'percent'" class="text-[0.6rem] font-bold text-gray-400 dark:text-neutral-500">S/.</span>
          <span class="text-base sm:text-lg lg:text-xl font-black text-gray-900 dark:text-neutral-50 tracking-tight leading-none">
            {{ formattedAmount }}
          </span>
          <span v-if="unit === 'percent'" class="text-xs font-bold text-gray-400 dark:text-neutral-500">%</span>
        </div>
        <span
          v-if="delta !== null && delta !== undefined"
          class="mt-1.5 inline-flex w-fit items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold"
          :class="deltaClass"
        >
          {{ deltaLabel }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(defineProps<{
  title: string;
  amount: number;
  typeTransaction?: string;
  unit?: "currency" | "percent";
  delta?: number | null;
  deltaUnit?: "percent" | "points";
  deltaGoodWhen?: "up" | "down";
}>(), {
  unit: "currency",
  delta: null,
  deltaUnit: "percent",
  deltaGoodWhen: "up",
});

const formattedAmount = computed(() => {
  if (props.unit === "percent") {
    return new Intl.NumberFormat('es-PE', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }).format(props.amount);
  }

  return new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(props.amount);
});

const deltaLabel = computed(() => {
  const value = props.delta ?? 0;
  const arrow = value > 0 ? "↑" : value < 0 ? "↓" : "→";
  const sign = value > 0 ? "+" : "";
  const suffix = props.deltaUnit === "points" ? " pp" : "%";

  return `${arrow} ${sign}${value.toFixed(1)}${suffix}`;
});

const deltaClass = computed(() => {
  const value = props.delta ?? 0;
  if (value === 0) {
    return "bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400";
  }

  const isGood = props.deltaGoodWhen === "down" ? value < 0 : value > 0;

  return isGood
    ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300"
    : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300";
});

const gradientClass = computed(() => {
  if (props.typeTransaction === "income") {
    return "bg-gradient-to-br from-emerald-400 to-teal-600 text-emerald-600";
  } else if (props.typeTransaction === "expense") {
    return "bg-gradient-to-br from-rose-400 to-red-600 text-rose-600";
  } else if (props.typeTransaction === "savings") {
    return "bg-gradient-to-br from-amber-400 to-orange-600 text-amber-600";
  } else {
    return "bg-gradient-to-br from-blue-400 to-indigo-600 text-blue-600";
  }
});

const accentColor = computed(() => {
  if (props.typeTransaction === "income") return "bg-emerald-400";
  if (props.typeTransaction === "expense") return "bg-rose-400";
  if (props.typeTransaction === "savings") return "bg-amber-400";
  return "bg-blue-400";
});
</script>

<style scoped>
</style>
