<template>
  <div class="cursor-grab px-3 py-2.5 active:cursor-grabbing" draggable="true"
    @dragstart="emit('drag-start', $event)" @dragover.prevent="emit('drag-over', $event)"
    @dragleave="emit('drag-leave')" @drop.prevent="emit('drop')" @dragend="emit('drag-end')"
    :class="dragActive ? 'bg-action/5' : ''">
    <div class="flex items-start gap-2">
      <MealThumb :meal="mealValue" :title="title" :kind="kind" :image-url="imageUrl" size="sm"
        :muted="!hasEntry" />
      <div class="min-w-0 flex-1">
        <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ mealLabel }}</p>
        <template v-if="hasEntry">
          <div class="mt-0.5 flex items-center gap-1.5">
            <p v-tooltip="title ?? ''" class="truncate text-sm font-semibold text-ink">
              {{ title }}
            </p>
            <span v-if="kind === 'leftover'"
              class="shrink-0 rounded-full bg-warning/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-warning">
              {{ kindLabel }}
            </span>
            <span v-if="isAi" title="Recomendación de IA"
              class="inline-flex shrink-0 items-center gap-1 rounded-full bg-ai/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-ai">
              <span aria-hidden="true">✦</span> IA
            </span>
            <span v-if="rescheduled"
              class="shrink-0 rounded-full bg-action/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-action-strong">
              Reprogramada
            </span>
          </div>
          <p v-if="drinkTitle" v-tooltip="drinkTitle ?? ''"
            class="mt-0.5 truncate text-2xs font-semibold text-action-strong">
            + {{ drinkTitle }}
          </p>
          <p class="mt-0.5 text-2xs text-ink-faint">{{ meta }}</p>
          <p v-if="nutrition" class="mt-1 text-2xs font-semibold tabular-nums text-ink-muted">
            {{ nutrition }}
          </p>
        </template>
        <p v-else class="mt-1 text-xs text-ink-faint">Sin propuesta</p>
      </div>
      <div class="grid shrink-0 grid-cols-2 gap-1">
        <IconButton label="Mover" icon="hi-switch-horizontal" size="sm" variant="outline"
          :disabled="applying" @click="emit('move')" />
        <IconButton :label="hasEntry ? 'Cambiar' : 'Elegir'" icon="hi-pencil" size="sm"
          variant="outline" :disabled="applying" @click="emit('choose')" />
        <IconButton label="Otra opción" icon="hi-sparkles" size="sm" variant="soft"
          :loading="alternativeLoading" :disabled="applying || alternativeLoading"
          @click="emit('alternative')" />
        <IconButton v-if="hasEntry" label="Quitar" icon="hi-trash" size="sm"
          variant="danger" :disabled="applying" @click="remove" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import IconButton from "@/components/IconButton.vue";
import MealThumb from "@/views/shopping/components/MealThumb.vue";
import type { MealType } from "@/interfaces/IShopping";

const props = defineProps<{
  mealValue: MealType;
  mealLabel: string;
  title: string | null;
  drinkTitle: string | null;
  meta: string;
  nutrition: string | null;
  kind: 'recipe' | 'leftover' | 'eat_out' | 'free' | null;
  kindLabel: string | null;
  isAi: boolean;
  rescheduled: boolean;
  imageUrl: string | null;
  hasEntry: boolean;
  entryId: number | null;
  applying: boolean;
  alternativeLoading: boolean;
  dragActive: boolean;
}>();

const emit = defineEmits<{
  move: [];
  choose: [];
  alternative: [];
  remove: [id: number];
  "drag-start": [event: DragEvent];
  "drag-over": [event: DragEvent];
  "drag-leave": [];
  drop: [];
  "drag-end": [];
}>();

const remove = () => {
  if (props.entryId !== null) emit("remove", props.entryId);
};
</script>
