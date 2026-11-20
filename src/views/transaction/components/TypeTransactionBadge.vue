<template>
  <Badge v-if="type === 'income'" variant="success">Ingreso</Badge>
  <Badge v-else-if="type === 'expense'" variant="danger">Gasto</Badge>
</template>

<script setup lang="ts">
import Badge from "@/components/Badge.vue";

defineProps<{
  type: string;
}>();
</script>
