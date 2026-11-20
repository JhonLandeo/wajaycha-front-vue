<template>
  <Card size="lg" padding="md" data-testid="widget" :class="[spanClass, minHeight, 'relative flex flex-col']">
    <!--
      Edit controls live ABOVE the widget instead of floating over it: the
      charts already put a title, a toggle or a total on their top-right, and an
      absolutely positioned toolbar would sit on top of them.
    -->
    <div
      v-if="editing"
      class="mb-2 flex items-center justify-between gap-2 rounded-xl bg-surface-raised px-2 py-1"
    >
      <span class="truncate text-2xs font-bold uppercase tracking-widest text-ink-faint">
        {{ title }}
      </span>
      <div class="flex shrink-0 items-center gap-1">
        <IconButton
          class="drag-handle cursor-grab active:cursor-grabbing"
          size="sm"
          icon="hi-menu"
          :label="`Mover ${title}`" />
        <IconButton
          size="sm"
          icon="hi-chevron-down"
          class="rotate-180"
          :label="`Subir ${title}`"
          @click="$emit('moveUp')" />
        <IconButton
          size="sm"
          icon="hi-chevron-down"
          :label="`Bajar ${title}`"
          @click="$emit('moveDown')" />
        <IconButton
          size="sm"
          :icon="visible ? 'oi-eye-closed' : 'oi-eye'"
          :label="`${visible ? 'Ocultar' : 'Mostrar'} ${title}`"
          @click="$emit('toggle')" />
      </div>
    </div>

    <div class="flex-1 min-h-0 transition-opacity" :class="{ 'opacity-40 pointer-events-none': !visible }">
      <slot />
    </div>
  </Card>
</template>

<script setup lang="ts">
import Card from "@/components/Card.vue";
import IconButton from "@/components/IconButton.vue";

defineProps<{
  editing: boolean;
  visible: boolean;
  title: string;
  spanClass: string;
  minHeight: string;
}>();

defineEmits<{
  toggle: [];
  moveUp: [];
  moveDown: [];
}>();
</script>
