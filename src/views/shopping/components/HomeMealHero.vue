<template>
  <Card as="section" size="lg" padding="md" aria-labelledby="next-meal-heading">
    <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">
      {{ eyebrow }} · {{ meal.label }}
    </p>

    <div class="mt-1 flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <h2 id="next-meal-heading" class="text-xl font-black tracking-tight text-ink">
          {{ meal.title }}
        </h2>
        <p class="mt-1 text-sm text-ink-muted">{{ meal.meta }}</p>
      </div>
      <Badge v-if="meal.entry" :variant="badgeVariantFor(meal.entry.status)" size="md">
        {{ meal.entry.status_label }}
      </Badge>
    </div>

    <div class="mt-4 flex flex-wrap gap-2">
      <Button v-if="!meal.entry" @click="emit('plan', meal.value)">
        Agregar
      </Button>
      <Button v-else-if="meal.entry.status === 'planned'" :loading="updatingId === meal.entry.id"
        @click="complete">
        {{ completeLabelFor(meal.entry.kind) }}
      </Button>
      <IconButton v-if="meal.entry" label="Más estados" icon="hi-chevron-down" variant="outline"
        @click="openStatus" />
      <Button variant="ghost" @click="emit('openToday')">Ver hoy</Button>
    </div>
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

const props = defineProps<{
  meal: HomeMeal;
  eyebrow: string;
  updatingId: number | null;
}>();

const emit = defineEmits<{
  (e: "complete", entry: IMealPlanEntry): void;
  (e: "openStatus", entry: IMealPlanEntry): void;
  (e: "plan", meal: MealType): void;
  (e: "openToday"): void;
}>();

const complete = () => {
  if (props.meal.entry) emit("complete", props.meal.entry);
};

const openStatus = () => {
  if (props.meal.entry) emit("openStatus", props.meal.entry);
};
</script>
