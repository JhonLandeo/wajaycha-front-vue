<template>
  <Card as="section" padding="md" aria-labelledby="other-meals-heading">
    <h2 id="other-meals-heading" class="text-sm font-bold text-ink">{{ title }}</h2>

    <ul class="mt-2 divide-y divide-line-soft">
      <li v-for="meal in meals" :key="meal.value" class="flex flex-wrap items-center gap-2 py-3">
        <div class="w-16 shrink-0 text-2xs font-bold uppercase tracking-wider text-ink-faint">
          {{ meal.label }}
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-ink">{{ meal.title }}</p>
          <p class="truncate text-2xs text-ink-faint">{{ meal.meta }}</p>
        </div>

        <template v-if="meal.entry">
          <Badge :variant="badgeVariantFor(meal.entry.status)">{{ meal.entry.status_label }}</Badge>
          <Button v-if="meal.entry.status === 'planned'" size="sm" variant="soft"
            :loading="updatingId === meal.entry.id" @click="complete(meal.entry)">
            {{ completeLabelFor(meal.entry.kind) }}
          </Button>
          <IconButton label="Más estados" icon="hi-chevron-down" variant="ghost"
            @click="openStatus(meal.entry)" />
        </template>
        <Button v-else size="sm" variant="outline" @click="emit('plan', meal.value)">Agregar</Button>
      </li>
    </ul>
  </Card>
</template>

<script lang="ts" setup>
import type { IMealPlanEntry, MealType } from "@/interfaces/IShopping";
import { badgeVariantFor, completeLabelFor } from "@/utils/mealStatus";
import type { HomeMeal } from "@/views/shopping/homeMeal";
import Badge from "@/components/Badge.vue";
import Button from "@/components/Button.vue";
import Card from "@/components/Card.vue";
import IconButton from "@/components/IconButton.vue";

defineProps<{
  meals: HomeMeal[];
  title: string;
  updatingId: number | null;
}>();

const emit = defineEmits<{
  (e: "complete", entry: IMealPlanEntry): void;
  (e: "openStatus", entry: IMealPlanEntry): void;
  (e: "plan", meal: MealType): void;
}>();

const complete = (entry: IMealPlanEntry) => emit("complete", entry);
const openStatus = (entry: IMealPlanEntry) => emit("openStatus", entry);
</script>
