<template>
  <div
    class="flex flex-col items-center justify-center gap-2 text-center"
    :class="compact ? 'py-4' : 'py-8'">
    <slot name="icon">
      <OhVueIcon
        v-if="icon"
        :name="icon"
        scale="1.8"
        class="text-ink-faint"
        aria-hidden="true" />
    </slot>

    <p class="text-base font-semibold text-ink">{{ title }}</p>
    <p v-if="description" class="max-w-sm text-sm text-ink-muted">{{ description }}</p>

    <slot name="action" />
  </div>
</template>

<script lang="ts" setup>
import { OhVueIcon } from "oh-vue-icons";

withDefaults(defineProps<{
  title: string;
  description?: string;
  icon?: string;
  compact?: boolean;
}>(), {
  description: "",
  icon: "",
  compact: false,
});
</script>
