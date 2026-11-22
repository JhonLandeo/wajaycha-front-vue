<template>
  <section class="card p-3" aria-labelledby="pending-meals-title">
    <div class="flex flex-wrap items-baseline justify-between gap-1">
      <h2 id="pending-meals-title" class="text-sm font-bold text-ink">Pendientes</h2>
      <p class="text-2xs text-ink-faint">Comidas que quedaron sin cocinar</p>
    </div>
    <ul class="mt-1 divide-y divide-line-soft">
      <li v-for="entry in entries" :key="entry.id" class="flex items-center justify-between gap-2 py-2">
        <div class="min-w-0">
          <p v-tooltip="title(entry)" class="truncate text-sm font-semibold text-ink">{{ title(entry) }}</p>
          <p class="text-2xs text-ink-muted">
            {{ formatDayMonth(entry.plan_date) }} · {{ entry.meal_type_label }} · {{ entry.status_label }}
          </p>
        </div>
        <Button size="sm" variant="outline" :loading="reprogrammingId === entry.id"
          :disabled="reprogrammingId !== null" @click="emit('reprogram', entry)">
          Reprogramar
        </Button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import Button from "@/components/Button.vue";
import { formatDayMonth } from "@/utils/shoppingFormat";
import type { IMealPlanEntry } from "@/interfaces/IShopping";

defineProps<{
  entries: IMealPlanEntry[];
  reprogrammingId: number | null;
}>();

const emit = defineEmits<{
  reprogram: [entry: IMealPlanEntry];
}>();

const title = (entry: IMealPlanEntry): string =>
  entry.recipe?.name ?? entry.leftover_from?.recipe_name ?? "Receta";
</script>
