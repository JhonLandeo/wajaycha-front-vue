<template>
  <div
    class="max-w-sm p-6 bg-white rounded-lg shadow-md border border-gray-200"
  >
    <div class="flex items-center">
      <!-- Icono -->
      <div class="p-3 rounded-full" :class="backgroundColor">
        <v-icon v-if="typeTransaction === 'income'" scale="2"  fill="white" name="gi-receive-money" />
        <v-icon v-else-if="typeTransaction === 'expense'" scale="2" fill="white" name="gi-pay-money" />
        <v-icon v-else scale="2" fill="white" name="md-balance" />
      
      </div>
      <div class="ml-4">
        <h2 class="text-lg font-semibold text-gray-700">
          {{ title }}
        </h2>
        <p class="text-2xl font-bold text-gray-900">S/. {{ amount }}</p>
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
const backgroundColor = computed(() => {
  if (props.typeTransaction === "income") {
    return "bg-green-400";
  } else if (props.typeTransaction === "expense") {
    return "bg-red-400";
  } else {
    return "bg-blue-400";
  }
});
</script>

<style>
</style>