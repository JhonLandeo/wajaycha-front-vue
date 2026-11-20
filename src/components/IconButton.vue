<template>
  <button type="button" :aria-label="label" :title="label" :disabled="disabled"
    :aria-busy="loading ? 'true' : undefined"
    :aria-expanded="expanded === undefined ? undefined : expanded ? 'true' : 'false'"
    :aria-pressed="pressed === undefined ? undefined : pressed ? 'true' : 'false'"
    class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action/40 disabled:opacity-50"
    :class="[sizeClass, variantClass]" @click="emit('click')">
    <v-icon :name="icon" :scale="iconScale" :class="{ 'animate-spin': loading }" aria-hidden="true" />
    <span v-if="showLabel" class="text-xs font-bold">{{ label }}</span>
  </button>
</template>

<script lang="ts" setup>
import { computed } from 'vue';

type IconButtonVariant = 'ghost' | 'outline' | 'soft' | 'danger' | 'primary';
type IconButtonSize = 'sm' | 'md';

const props = withDefaults(defineProps<{
  label: string;
  icon: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  disabled?: boolean;
  loading?: boolean;
  showLabel?: boolean;
  expanded?: boolean;
  pressed?: boolean;
  selected?: boolean;
  tone?: 'default' | 'info';
}>(), {
  variant: 'ghost',
  size: 'md',
  disabled: false,
  loading: false,
  showLabel: false,
  expanded: undefined,
  pressed: undefined,
  selected: false,
  tone: 'default'
});

const emit = defineEmits<{
  (e: 'click'): void;
}>();

const sizeClass = computed(() => {
  if (props.showLabel) return 'h-11 px-3';
  return props.size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
});

const iconScale = computed(() => (props.size === 'sm' && !props.showLabel ? 0.7 : 0.9));

const variantClass = computed(() => {
  if (props.selected) return 'bg-action-solid text-white';
  if (props.tone === 'info') return 'text-info hover:bg-info/10';
  return {
    ghost: 'text-ink-muted hover:bg-surface-hover hover:text-ink',
    outline: 'border border-line bg-surface text-ink-soft hover:border-action/40 hover:bg-action/5 hover:text-action-strong',
    soft: 'bg-action/10 text-action-strong hover:bg-action/15',
    danger: 'text-danger hover:bg-danger/10',
    primary: 'bg-action-solid text-white hover:bg-action-solid/90'
  }[props.variant];
});
</script>
