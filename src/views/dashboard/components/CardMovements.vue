<template>
  <div
    class="relative overflow-hidden group p-5 bg-white dark:bg-neutral-800 rounded-[2rem] shadow-sm hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500 border border-gray-100 dark:border-neutral-700/50 hover:-translate-y-1"
  >
    <!-- Background Decorator -->
    <div 
      class="absolute -right-4 -top-4 w-24 h-24 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"
      :class="accentColor"
    ></div>

    <div class="flex items-center gap-4 relative z-10 h-full">
      <!-- Icon with Gradient -->
      <div 
        :class="[gradientClass, 'w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shadow-current/20 shrink-0 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3']"
      >
        <v-icon v-if="typeTransaction === 'income'" scale="1.2" fill="white" name="gi-receive-money" />
        <v-icon v-else-if="typeTransaction === 'expense'" scale="1.2" fill="white" name="gi-pay-money" />
        <v-icon v-else scale="1.2" fill="white" name="md-balance" />
      </div>
      
      <div class="flex flex-col flex-1 min-w-0">
        <span class="text-[10px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest leading-none mb-1">
          {{ title }}
        </span>
        <div class="flex items-baseline gap-1">
          <span class="text-[0.65rem] font-bold text-gray-400 dark:text-neutral-500">S/.</span>
          <span class="text-xl font-black text-gray-900 dark:text-neutral-50 tracking-tight leading-none">
            {{ formattedAmount }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  typeTransaction: {
    type: String,
    required: false,
  },
});

const formattedAmount = computed(() => {
  return new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(props.amount);
});

const gradientClass = computed(() => {
  if (props.typeTransaction === "income") {
    return "bg-gradient-to-br from-emerald-400 to-teal-600 text-emerald-600";
  } else if (props.typeTransaction === "expense") {
    return "bg-gradient-to-br from-rose-400 to-red-600 text-rose-600";
  } else {
    return "bg-gradient-to-br from-blue-400 to-indigo-600 text-blue-600";
  }
});

const accentColor = computed(() => {
  if (props.typeTransaction === "income") return "bg-emerald-400";
  if (props.typeTransaction === "expense") return "bg-rose-400";
  return "bg-blue-400";
});
</script>

<style scoped>
</style>