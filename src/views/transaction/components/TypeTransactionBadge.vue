<template>
  <div v-if="type === 'income'"
    class="inline-flex px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800">
    <span class="text-[10px] uppercase font-bold tracking-widest text-green-600 dark:text-green-500">Ingreso</span>
  </div>
  <div v-else-if="type === 'expense'" 
    class="inline-flex px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800">
    <span class="text-[10px] uppercase font-bold tracking-widest text-red-600 dark:text-red-500">Gasto</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  type: string;
}>();
</script>
