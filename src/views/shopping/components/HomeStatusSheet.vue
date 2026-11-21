<template>
  <BaseBottomSheet :title="`Estado de ${title}`" @close="emit('close')">
    <div class="flex flex-col gap-2">
      <Button v-for="option in MEAL_STATUS_OPTIONS" :key="option.value" variant="outline" block
        :class="selectedStatus === option.value ? 'border-action bg-action/10 text-action-strong' : ''"
        @click="emit('select', option.value)">
        {{ option.label }}
      </Button>
    </div>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import Button from "@/components/Button.vue";
import { MEAL_STATUS_OPTIONS, type MealEntryStatus } from "@/utils/mealStatus";

defineProps<{
  title: string;
  selectedStatus: MealEntryStatus;
}>();

const emit = defineEmits<{
  (e: "select", status: MealEntryStatus): void;
  (e: "close"): void;
}>();
</script>
