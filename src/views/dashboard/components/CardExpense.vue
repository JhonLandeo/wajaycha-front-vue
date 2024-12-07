<template>
  <div
    class="max-w-sm mx-auto p-6 bg-white rounded-lg shadow-md border border-gray-200"
  >
    <div class="flex items-center">
      <!-- Icono -->
      <div class="p-3 rounded-full" :class="backgroundColor">
        <ArrowTrendingUpIcon
          v-if="typeTransaction === 'income'"
          class="text-green-500 size-6"
        />
        <ArrowTrendingDownIcon
          v-else-if="typeTransaction === 'expense'"
          class="text-red-500 size-6"
        />
        <DocumentTextIcon v-else class="text-blue-500 size-6" />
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
import { ArrowTrendingDownIcon } from "@heroicons/vue/24/outline";
import { ArrowTrendingUpIcon, DocumentTextIcon } from "@heroicons/vue/24/solid";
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
    return "bg-green-300";
  } else if (props.typeTransaction === "expense") {
    return "bg-red-300";
  } else {
    return "bg-blue-300";
  }
});
</script>

<style>
</style>