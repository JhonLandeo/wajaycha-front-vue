<template>
  <article class="card flex h-full flex-col overflow-hidden">
    <div class="relative">
      <MealThumb :meal="recipe.meal_types[0] ?? 'lunch'" :title="recipe.name" :image-url="recipe.image_url"
        size="lg" flat />
      <div class="absolute left-2 top-2 flex flex-wrap gap-1">
        <Badge :variant="originVariant" size="md">{{ originText }}</Badge>
        <Badge v-if="!isEnabled" variant="warning" size="md">Inactiva</Badge>
      </div>
    </div>

    <div class="flex flex-1 flex-col p-4">
      <h3 class="line-clamp-2 text-base font-bold text-ink">{{ recipe.name }}</h3>
      <p class="mt-0.5 line-clamp-1 text-xs text-ink-muted">{{ subtitle }}</p>

      <dl class="mt-3 grid grid-cols-3 gap-2">
        <div class="rounded-xl bg-surface-raised p-2">
          <dt class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Tiempo</dt>
          <dd class="mt-0.5 text-sm font-black tabular-nums text-ink">{{ prepLabel }}</dd>
        </div>
        <div class="rounded-xl bg-surface-raised p-2">
          <dt class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Porciones</dt>
          <dd class="mt-0.5 text-sm font-black tabular-nums text-ink">{{ recipe.base_servings }}</dd>
        </div>
        <div class="rounded-xl bg-surface-raised p-2">
          <dt class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Ingredientes</dt>
          <dd class="mt-0.5 text-sm font-black tabular-nums text-ink">{{ recipe.ingredients.length }}</dd>
        </div>
      </dl>

      <p class="mt-3 line-clamp-2 text-xs text-ink-soft">{{ ingredientsPreview }}</p>

      <div v-if="dietLabels.length > 0" class="mt-2 flex flex-wrap gap-1">
        <Badge v-for="label in dietLabels" :key="label" variant="neutral">{{ label }}</Badge>
      </div>

      <div class="mt-auto flex items-center justify-end gap-2 border-t border-line-soft pt-3">
        <Button size="sm" variant="outline" @click="emit('edit', recipe)">Editar</Button>
        <IconButton label="Más acciones" icon="hi-dots-horizontal" variant="ghost"
          @click="emit('actions', recipe)" />
      </div>
    </div>
  </article>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { DietTag, IRecipe, MealType } from "@/interfaces/IShopping";
import Badge from "@/components/Badge.vue";
import Button from "@/components/Button.vue";
import IconButton from "@/components/IconButton.vue";
import MealThumb from "@/views/shopping/components/MealThumb.vue";

const props = defineProps<{ recipe: IRecipe }>();

const emit = defineEmits<{
  (e: "edit", recipe: IRecipe): void;
  (e: "actions", recipe: IRecipe): void;
}>();

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Desayuno",
  lunch: "Almuerzo",
  dinner: "Cena"
};

const DIET_LABELS: Record<DietTag, string> = {
  vegetarian: "Vegetariano",
  vegan: "Vegano",
  high_protein: "Alto en proteína",
  light: "Ligero"
};

const isEnabled = computed(() => props.recipe.is_enabled ?? props.recipe.is_active);

const originVariant = computed<"neutral" | "info" | "ai">(() => {
  if (props.recipe.is_global) return "neutral";
  return props.recipe.origin === "ai" ? "ai" : "info";
});

const originText = computed(() => {
  if (props.recipe.is_global) return "Catálogo";
  return props.recipe.origin === "ai" ? "Propuesta IA" : "Propia";
});

const subtitle = computed(() => {
  const meals = props.recipe.meal_types.map((meal) => MEAL_LABELS[meal]).join(" · ");

  return [meals, props.recipe.cuisine_label].filter(Boolean).join(" · ");
});

const prepLabel = computed(() =>
  props.recipe.prep_minutes === null ? "—" : `${props.recipe.prep_minutes} min`
);

const ingredientsPreview = computed(() => {
  const names = props.recipe.ingredients
    .map((ingredient) => ingredient.product_name)
    .filter((name): name is string => Boolean(name));

  if (names.length === 0) return "Sin ingredientes";
  const shown = names.slice(0, 3).join(", ");
  const rest = names.length - 3;

  return rest > 0 ? `${shown} +${rest}` : shown;
});

const dietLabels = computed(() =>
  (props.recipe.diet_tags ?? []).map((tag) => DIET_LABELS[tag])
);
</script>
