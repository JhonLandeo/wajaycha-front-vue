<template>
  <Card
    padding="none"
    data-testid="kpi-card"
    class="relative overflow-hidden group p-3 sm:p-4 hover:shadow-2xl hover:shadow-action/5 transition-all duration-500 hover:-translate-y-1"
  >
    <!-- Background Decorator: kept fully inside the card so a two-column phone
         layout cannot push its box past the viewport, clipped or not. -->
    <div
      class="absolute right-0 -top-4 w-24 h-24 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"
      :class="accentColor"
    ></div>

    <div class="flex items-center gap-3 relative z-raised h-full">
      <!-- Icon with Gradient -->
      <div
        :class="[gradientClass, 'w-9 h-9 rounded-xl flex items-center justify-center shadow-lg shrink-0 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3']"
      >
        <v-icon v-if="typeTransaction === 'income'" scale="1.2" fill="white" name="gi-receive-money" />
        <v-icon v-else-if="typeTransaction === 'expense'" scale="1.2" fill="white" name="gi-pay-money" />
        <v-icon v-else-if="typeTransaction === 'savings'" scale="1.2" fill="white" name="md-savings-outlined" />
        <v-icon v-else scale="1.2" fill="white" name="md-balance" />
      </div>

      <div class="flex flex-col flex-1 min-w-0">
        <span class="text-2xs font-bold text-ink-faint uppercase tracking-widest leading-none mb-1">
          {{ title }}
        </span>
        <div class="flex items-baseline gap-1">
          <span v-if="unit !== 'percent'" class="text-2xs font-bold text-ink-faint">S/.</span>
          <span class="text-base sm:text-lg lg:text-xl font-black text-ink tracking-tight leading-none">
            {{ formattedAmount }}
          </span>
          <span v-if="unit === 'percent'" class="text-xs font-bold text-ink-faint">%</span>
        </div>
        <span
          v-if="delta !== null && delta !== undefined"
          class="mt-1.5 inline-flex w-fit items-center rounded-md px-1.5 py-0.5 text-2xs font-bold"
          :class="deltaClass"
        >
          {{ deltaLabel }}
        </span>
      </div>
    </div>
  </Card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import Card from "@/components/Card.vue";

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
    return "bg-surface-hover text-ink-muted";
  }

  const isGood = props.deltaGoodWhen === "down" ? value < 0 : value > 0;

  return isGood
    ? "bg-success/10 text-success"
    : "bg-danger/10 text-danger";
});

const gradientClass = computed(() => {
  if (props.typeTransaction === "income") {
    return "bg-success text-success shadow-success/20";
  } else if (props.typeTransaction === "expense") {
    return "bg-danger text-danger shadow-danger/20";
  } else if (props.typeTransaction === "savings") {
    return "bg-warning text-warning shadow-warning/20";
  } else {
    return "bg-info text-info shadow-info/20";
  }
});

const accentColor = computed(() => {
  if (props.typeTransaction === "income") return "bg-success";
  if (props.typeTransaction === "expense") return "bg-danger";
  if (props.typeTransaction === "savings") return "bg-warning";
  return "bg-info";
});
</script>
