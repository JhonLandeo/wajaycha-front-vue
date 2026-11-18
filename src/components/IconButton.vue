<template>
  <button type="button" :aria-label="label" :title="label" :disabled="disabled"
    :aria-busy="loading ? 'true' : undefined"
    class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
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
}>(), {
  variant: 'ghost',
  size: 'md',
  disabled: false,
  loading: false,
  showLabel: false
});

const emit = defineEmits<{
  (e: 'click'): void;
}>();

const sizeClass = computed(() => {
  if (props.showLabel) return 'h-11 px-3';
  return props.size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
});

const iconScale = computed(() => (props.size === 'sm' && !props.showLabel ? 0.7 : 0.9));

const variantClass = computed(() => ({
  ghost: 'text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-neutral-400 dark:hover:bg-neutral-700/40 dark:hover:text-neutral-100',
  outline: 'border border-gray-200 bg-white text-gray-600 hover:border-primary/40 hover:bg-primary/5 hover:text-primaryDeep dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700/40',
  soft: 'bg-primary/10 text-primaryDeep hover:bg-primary/15 dark:text-primary',
  danger: 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20',
  primary: 'bg-primary text-white hover:bg-primaryDeep'
}[props.variant]));
</script>
