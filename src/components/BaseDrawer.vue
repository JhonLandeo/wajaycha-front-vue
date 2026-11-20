<template>
  <teleport to="body">
    <!-- Backdrop -->
    <transition
      enter-active-class="transition-opacity ease-linear duration-300"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity ease-linear duration-300"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-show="modelValue" class="fixed inset-0 z-overlay bg-transparent" @click="$emit('update:modelValue', false)"></div>
    </transition>

    <!-- Drawer Panel -->
    <transition
      enter-active-class="transition ease-in-out duration-300 transform"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transition ease-in-out duration-300 transform"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full"
    >
      <div v-show="modelValue" class="fixed inset-y-0 right-0 z-sheet w-full max-w-sm flex flex-col bg-surface shadow-2xl border-l border-line-soft">
        <!-- Header -->
        <div class="flex flex-shrink-0 items-center justify-between px-6 py-4 border-b border-line-soft">
          <h2 class="text-lg font-bold text-ink">{{ title }}</h2>
          <button @click="$emit('update:modelValue', false)" class="p-2 -mr-2 rounded-lg text-ink-faint hover:text-ink-muted hover:bg-surface-hover hover:bg-surface-hover transition-colors focus:ring-2 focus:ring-action">
            <v-icon name="hi-x" />
          </button>
        </div>
        
        <!-- Content -->
        <div class="flex-1 overflow-y-auto p-6">
          <slot></slot>
        </div>
        
        <!-- Footer (Optional) -->
        <div v-if="$slots.footer" class="p-6 border-t border-line-soft bg-surface-raised/50 flex-shrink-0">
           <slot name="footer"></slot>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup lang="ts">
import { watch, onUnmounted } from 'vue';

const props = defineProps<{
  modelValue: boolean;
  title?: string;
}>();

defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

watch(() => props.modelValue, (isOpen) => {
  if (isOpen) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});

onUnmounted(() => {
  document.body.style.overflow = '';
});
</script>
