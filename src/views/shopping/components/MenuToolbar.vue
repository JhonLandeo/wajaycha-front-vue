<template>
  <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div class="flex items-center gap-3">
      <span aria-hidden="true"
        class="hidden h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-success/10 text-2xl shadow-sm from-action/10 to-success/10 sm:flex">
        🍽️
      </span>
      <div>
        <h2 class="text-lg font-bold text-ink">Menú semanal</h2>
        <p class="text-sm text-ink-muted">{{ weekRangeLabel }}</p>
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-1.5">
      <Button variant="outline" class="min-h-11 px-3 text-sm" @click="emit('shopping')">
        <v-icon name="hi-shopping-cart" scale="0.8" aria-hidden="true" />
        <span>Ver compra</span>
      </Button>
      <Button variant="outline" class="min-h-11 px-3 text-sm" @click="emit('share')">
        <v-icon name="hi-share" scale="0.8" aria-hidden="true" />
        <span>Compartir</span>
      </Button>
      <Button type="button" class="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm disabled:opacity-60"
        :disabled="suggesting || visibleDaysCount === 0 || weekIsPast" @click="emit('suggest')">
        <v-icon name="hi-sparkles" scale="0.8" aria-hidden="true" />
        <span>{{ suggesting ? 'Sugiriendo…' : 'Sugerir semana' }}</span>
      </Button>
      <IconButton label="Más acciones" icon="hi-dots-horizontal" variant="outline" :expanded="actionsOpen"
        @click="emit('more')" />
    </div>
  </div>

  <div class="mb-4 flex flex-wrap items-center gap-2">
    <div class="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1 border-line bg-surface">
      <IconButton label="Semana anterior" icon="hi-chevron-left" @click="emit('previous')" />
      <Button variant="ghost" size="sm" @click="emit('today')">Hoy</Button>
      <IconButton label="Semana siguiente" icon="hi-chevron-right" @click="emit('next')" />
    </div>
    <label
      class="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 border-line bg-surface">
      <v-icon name="hi-calendar" scale="0.75" class="text-ink-faint" aria-hidden="true" />
      <span class="sr-only">Elegir semana</span>
      <input type="date" class="bg-transparent text-xs font-semibold text-ink-soft outline-none text-ink-soft"
        :value="weekStart" @change="emit('selectWeek', $event)" />
    </label>
  </div>
</template>

<script lang="ts" setup>
import Button from "@/components/Button.vue";
import IconButton from "@/components/IconButton.vue";

defineProps<{
  weekRangeLabel: string;
  weekStart: string;
  suggesting: boolean;
  visibleDaysCount: number;
  weekIsPast: boolean;
  actionsOpen: boolean;
}>();

const emit = defineEmits<{
  (e: "shopping"): void;
  (e: "share"): void;
  (e: "suggest"): void;
  (e: "more"): void;
  (e: "previous"): void;
  (e: "today"): void;
  (e: "next"): void;
  (e: "selectWeek", event: Event): void;
}>();
</script>
