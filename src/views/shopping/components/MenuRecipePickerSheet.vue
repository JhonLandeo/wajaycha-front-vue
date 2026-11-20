<template>
  <BaseBottomSheet title="Elegir plato" :description="`Platos para ${mealLabel.toLowerCase()}.`" @close="emit('close')">
    <div class="space-y-3 pb-2">
      <input v-model="query" type="search" placeholder="Buscar plato…" aria-label="Buscar plato"
        class="form-input min-h-11 w-full rounded-xl text-sm" />

      <p v-if="filtered.length === 0" class="rounded-xl bg-surface-raised p-3 text-xs text-ink-muted bg-surface-raised text-ink-muted">
        No hay platos compatibles con esta comida.
      </p>

      <ul v-else class="divide-y divide-line-soft overflow-hidden rounded-xl border border-line divide-line-soft border-line">
        <li v-for="recipe in filtered" :key="recipe.id">
          <button type="button" class="flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-surface-hover/30"
            @click="emit('select', recipe)">
            <MealThumb :meal="meal" :title="recipe.name" :image-url="recipe.image_url" size="sm" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="truncate text-sm font-semibold text-ink">{{ recipe.name }}</p>
                <span v-if="recipe.origin === 'ai'"
                  class="inline-flex items-center gap-1 rounded-full bg-ai/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-ai bg-ai/10 text-ai">
                  <span aria-hidden="true">✦</span> IA
                </span>
                <span v-if="recipe.diet_tags?.includes('light')"
                  class="rounded-full bg-success/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-success bg-success/10 text-success">
                  Light
                </span>
              </div>
              <p class="mt-0.5 text-2xs text-ink-faint">
                {{ recipe.prep_minutes === null ? 'Sin tiempo' : `${recipe.prep_minutes} min` }}
                <template v-if="recipe.nutrition"> · {{ recipe.nutrition.calories_kcal }} kcal · {{ recipe.nutrition.carbs_g }} g carb</template>
              </p>
            </div>
            <v-icon name="hi-chevron-right" scale="0.7" class="mt-1 shrink-0 text-ink-faint" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </div>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import MealThumb from '@/views/shopping/components/MealThumb.vue';
import type { IRecipe, MealType } from '@/interfaces/IShopping';
import { matchesSearch } from '@/utils/shoppingFormat';

const props = defineProps<{
  recipes: IRecipe[];
  meal: MealType;
  mealLabel: string;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'select', recipe: IRecipe): void;
}>();

const query = ref('');

const filtered = computed(() =>
  props.recipes
    .filter((recipe) => recipe.course !== 'drink' && recipe.meal_types.includes(props.meal))
    .filter((recipe) => matchesSearch(recipe.name, query.value))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
);
</script>
