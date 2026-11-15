<template>
  <div :class="[spanClass, minHeight, 'card-lg relative p-4 flex flex-col']">
    <!--
      Edit controls live ABOVE the widget instead of floating over it: the
      charts already put a title, a toggle or a total on their top-right, and an
      absolutely positioned toolbar would sit on top of them.
    -->
    <div
      v-if="editing"
      class="mb-2 flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-2 py-1 dark:bg-neutral-800/60"
    >
      <span class="truncate text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-neutral-500">
        {{ title }}
      </span>
      <div class="flex shrink-0 items-center gap-1">
        <button
          type="button"
          class="drag-handle flex h-7 w-7 cursor-grab items-center justify-center rounded-lg text-gray-400 hover:bg-white hover:text-gray-700 active:cursor-grabbing dark:hover:bg-neutral-700 dark:hover:text-neutral-200"
          :aria-label="`Mover ${title}`"
          title="Arrastrar para reordenar"
        >
          ⠿
        </button>
        <button
          type="button"
          class="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-white hover:text-gray-700 dark:hover:bg-neutral-700 dark:hover:text-neutral-200"
          :aria-label="`Subir ${title}`"
          title="Subir"
          @click="$emit('moveUp')"
        >
          ↑
        </button>
        <button
          type="button"
          class="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-white hover:text-gray-700 dark:hover:bg-neutral-700 dark:hover:text-neutral-200"
          :aria-label="`Bajar ${title}`"
          title="Bajar"
          @click="$emit('moveDown')"
        >
          ↓
        </button>
        <button
          type="button"
          class="flex h-7 items-center justify-center rounded-lg px-2 text-[11px] font-bold text-gray-500 hover:bg-white hover:text-gray-700 dark:text-neutral-400 dark:hover:bg-neutral-700 dark:hover:text-neutral-200"
          :aria-label="`${visible ? 'Ocultar' : 'Mostrar'} ${title}`"
          @click="$emit('toggle')"
        >
          {{ visible ? 'Ocultar' : 'Mostrar' }}
        </button>
      </div>
    </div>

    <div class="flex-1 min-h-0 transition-opacity" :class="{ 'opacity-40 pointer-events-none': !visible }">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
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
