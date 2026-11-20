<template>
  <component :is="as" :class="classes">
    <slot />
  </component>
</template>

<script lang="ts" setup>
import { computed } from "vue";

type CardSize = "base" | "lg";
type CardPadding = "none" | "sm" | "md" | "lg";
type CardAs = "div" | "section" | "article" | "header" | "form";

const props = withDefaults(defineProps<{
  size?: CardSize;
  padding?: CardPadding;
  as?: CardAs;
}>(), {
  size: "base",
  padding: "none",
  as: "div",
});

const SIZES: Record<CardSize, string> = {
  base: "bg-surface rounded-2xl border border-line-soft shadow-sm",
  lg: "bg-surface rounded-3xl border border-line-soft shadow-sm",
};

const PADDING: Record<CardPadding, string> = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-6",
};

const classes = computed(() => [SIZES[props.size], PADDING[props.padding]]);
</script>
