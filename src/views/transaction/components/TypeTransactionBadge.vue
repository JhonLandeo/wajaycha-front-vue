<template>
  <div v-if="type === 'income'"
    class="inline-flex border border-green-600 px-2.5 py-0.5 rounded text-xs bg-green-50">
    <span class="text-green-600 font-medium">Ingreso</span>
  </div>
  <div v-else-if="type === 'expense'" 
    class="inline-flex border border-red-600 px-2.5 py-0.5 rounded text-xs bg-red-50">
    <span class="text-red-600 font-medium">Gasto</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  type: string;
}>();
</script>
