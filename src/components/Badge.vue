<template>
  <span :class="classes">
    <slot />
  </span>
</template>

<script lang="ts" setup>
import { computed } from "vue";

type BadgeVariant = "neutral" | "success" | "warning" | "danger" | "info" | "ai";
type BadgeSize = "sm" | "md";

const props = withDefaults(defineProps<{
  variant?: BadgeVariant;
  size?: BadgeSize;
}>(), {
  variant: "neutral",
  size: "sm",
});

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: "bg-surface-hover text-ink-muted",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
  info: "bg-info/10 text-info",
  ai: "bg-ai/10 text-ai",
};

const SIZES: Record<BadgeSize, string> = {
  sm: "px-1.5 py-0.5 text-2xs",
  md: "px-2 py-0.5 text-xs",
};

const classes = computed(() => [
  "inline-flex items-center gap-1 rounded-full font-bold uppercase tracking-wider",
  VARIANTS[props.variant],
  SIZES[props.size],
]);
</script>
