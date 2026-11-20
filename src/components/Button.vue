<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :aria-busy="loading ? 'true' : undefined"
    :aria-pressed="pressed === undefined ? undefined : pressed ? 'true' : 'false'"
    :class="classes"
    @click="emit('click', $event)">
    <svg
      v-if="loading"
      class="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-opacity="0.25" stroke-width="4" />
      <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
    </svg>
    <slot v-else name="leading" />
    <slot />
    <slot name="trailing" />
  </button>
</template>

<script lang="ts" setup>
import { computed } from "vue";

type ButtonVariant = "primary" | "outline" | "ghost" | "danger" | "danger-outline" | "soft" | "warning-soft";
type ButtonSize = "sm" | "md" | "lg";
type ButtonType = "button" | "submit" | "reset";

const props = withDefaults(defineProps<{
  variant?: ButtonVariant;
  size?: ButtonSize;
  type?: ButtonType;
  block?: boolean;
  disabled?: boolean;
  loading?: boolean;
  pressed?: boolean;
}>(), {
  variant: "primary",
  size: "md",
  type: "button",
  block: false,
  disabled: false,
  loading: false,
});

const emit = defineEmits<{
  (e: "click", event: MouseEvent): void;
}>();

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-action-solid text-white shadow-lg shadow-action/20 hover:shadow-action/40 active:scale-95",
  outline: "border border-line bg-surface text-ink-soft hover:bg-surface-hover active:scale-95",
  ghost: "text-ink-muted hover:bg-surface-hover hover:text-ink",
  danger: "bg-danger text-white shadow-lg shadow-danger/20 hover:shadow-danger/40 active:scale-95",
  "danger-outline": "border border-danger/30 text-danger hover:bg-danger/10 active:scale-95",
  soft: "bg-action/10 text-action-strong hover:bg-action/15",
  "warning-soft": "bg-warning/10 text-warning hover:bg-warning/20",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-11 rounded-xl px-3 text-xs",
  md: "min-h-11 rounded-2xl px-6 py-2.5 text-sm",
  lg: "min-h-12 rounded-2xl px-8 py-3 text-base",
};

const classes = computed(() => [
  "inline-flex items-center justify-center gap-2 font-bold transition-all duration-300 motion-reduce:transition-none",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action/40",
  "disabled:pointer-events-none disabled:opacity-50",
  VARIANTS[props.variant],
  SIZES[props.size],
  props.block ? "w-full" : "",
]);
</script>
