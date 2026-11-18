<template>
  <BaseBottomSheet :title="title" :description="description" @close="emit('close')">
    <div class="space-y-4 pb-2">
      <div class="flex flex-wrap gap-2">
        <button v-for="option in KIND_OPTIONS" :key="option.value" type="button"
          class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
          :class="kind === option.value ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
          :aria-pressed="kind === option.value" @click="kind = option.value">
          {{ option.label }}
        </button>
      </div>

      <template v-if="kind === 'recipe'">
        <div v-if="mainRecipeOptions.length === 0" class="rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-neutral-900/40 dark:text-neutral-400">
          No hay platos principales para esta comida. Agrega uno en Recetas.
        </div>
        <template v-else>
          <div>
            <p class="block text-sm font-semibold text-gray-700 dark:text-neutral-300">Receta</p>
            <button type="button"
              class="form-input mt-1.5 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl text-left text-sm"
              :class="{ 'border-red-500': errorFor('recipe_id') }" @click="pickerOpen = true">
              <span class="min-w-0 truncate">{{ selectedRecipe?.name ?? 'Elegir receta' }}</span>
              <span class="shrink-0 text-xs font-bold text-primaryDeep dark:text-primary">
                {{ selectedRecipe ? 'Cambiar' : 'Elegir' }}
              </span>
            </button>
            <p v-if="errorFor('recipe_id')" class="mt-1 text-xs text-red-500">{{ errorFor('recipe_id') }}</p>
          </div>

          <label class="block text-sm font-semibold text-gray-700 dark:text-neutral-300">
            Bebida (opcional)
            <select v-model.number="drinkRecipeId" class="form-input mt-1.5 min-h-[44px] w-full rounded-xl text-sm"
              :class="{ 'border-red-500': errorFor('drink_recipe_id') }">
              <option :value="0">Sin bebida</option>
              <option v-for="recipe in drinkRecipeOptions" :key="recipe.id" :value="recipe.id">{{ recipe.name }}</option>
            </select>
            <p v-if="errorFor('drink_recipe_id')" class="mt-1 text-xs text-red-500">{{ errorFor('drink_recipe_id') }}</p>
          </label>

          <div v-if="selectedRecipe || selectedDrinkRecipe" class="space-y-2">
            <div v-if="selectedRecipe" class="rounded-xl bg-gray-50 p-3 dark:bg-neutral-900/40">
              <p class="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                <span>Ingredientes · {{ selectedRecipe.name }}</span>
                <span v-if="selectedRecipe.origin === 'ai'"
                  class="rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] tracking-wide text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                  ✦ IA
                </span>
              </p>
              <ul class="mt-1.5 space-y-1">
                <li v-for="ingredient in selectedRecipe.ingredients ?? []"
                  :key="`main-${ingredient.product_id}-${ingredient.unit}`"
                  class="text-xs text-gray-600 dark:text-neutral-300">
                  {{ ingredientLabel(ingredient) }}
                </li>
              </ul>
            </div>
            <div v-if="selectedDrinkRecipe" class="rounded-xl bg-gray-50 p-3 dark:bg-neutral-900/40">
              <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Ingredientes · {{ selectedDrinkRecipe.name }}
              </p>
              <ul class="mt-1.5 space-y-1">
                <li v-for="ingredient in selectedDrinkRecipe.ingredients ?? []"
                  :key="`drink-${ingredient.product_id}-${ingredient.unit}`"
                  class="text-xs text-gray-600 dark:text-neutral-300">
                  {{ ingredientLabel(ingredient) }}
                </li>
              </ul>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <label class="text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Porciones a comer
              <input v-model.number="servings" type="number" min="1" max="20"
                class="form-input mt-1.5 min-h-[44px] w-full rounded-xl text-sm"
                :class="{ 'border-red-500': errorFor('servings') }" />
              <p v-if="errorFor('servings')" class="mt-1 text-xs text-red-500">{{ errorFor('servings') }}</p>
            </label>
            <label class="text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Porciones a cocinar
              <input v-model.number="cookServings" type="number" min="1" max="50"
                class="form-input mt-1.5 min-h-[44px] w-full rounded-xl text-sm"
                :class="{ 'border-red-500': errorFor('cook_servings') }" />
              <p v-if="errorFor('cook_servings')" class="mt-1 text-xs text-red-500">{{ errorFor('cook_servings') }}</p>
            </label>
          </div>

          <p v-if="leftoverServings > 0" class="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
            Cocinas {{ leftoverServings }} {{ leftoverServings === 1 ? 'porción extra' : 'porciones extra' }}.
            Puedes usarlas en otra comida como sobras.
          </p>
        </template>
      </template>

      <template v-else-if="kind === 'leftover'">
        <div v-if="availableSources.length === 0" class="rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-neutral-900/40 dark:text-neutral-400">
          No hay comidas anteriores con sobras disponibles.
        </div>
        <template v-else>
          <label class="block text-sm font-semibold text-gray-700 dark:text-neutral-300">
            Comida de origen
            <select v-model.number="leftoverSourceId" class="form-input mt-1.5 min-h-[44px] w-full rounded-xl text-sm"
              :class="{ 'border-red-500': errorFor('leftover_of_entry_id') }">
              <option :value="0">Elegir comida</option>
              <option v-for="source in availableSources" :key="source.entry.id" :value="source.entry.id">
                {{ source.label }} ({{ source.available }} disp.)
              </option>
            </select>
            <p v-if="errorFor('leftover_of_entry_id')" class="mt-1 text-xs text-red-500">{{ errorFor('leftover_of_entry_id') }}</p>
          </label>

          <label class="block text-sm font-semibold text-gray-700 dark:text-neutral-300">
            Porciones de sobras
            <input v-model.number="servings" type="number" min="1" max="20"
              class="form-input mt-1.5 min-h-[44px] w-full rounded-xl text-sm"
              :class="{ 'border-red-500': errorFor('servings') }" />
            <p v-if="errorFor('servings')" class="mt-1 text-xs text-red-500">{{ errorFor('servings') }}</p>
          </label>
        </template>
      </template>

      <div v-if="entry">
        <p class="text-sm font-semibold text-gray-700 dark:text-neutral-300">¿Qué pasó?</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button v-for="option in STATUS_OPTIONS" :key="option.value" type="button"
            class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
            :class="status === option.value ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
            :aria-pressed="status === option.value" @click="status = option.value">
            {{ option.label }}
          </button>
        </div>
      </div>

      <label class="block text-sm font-semibold text-gray-700 dark:text-neutral-300">
        Nota (opcional)
        <input v-model="notes" type="text" maxlength="255"
          class="form-input mt-1.5 min-h-[44px] w-full rounded-xl text-sm" />
      </label>
    </div>

    <template #actions>
      <button type="button" class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:opacity-50"
        :disabled="saving" @click="confirm">
        {{ saving ? 'Guardando…' : 'Guardar comida' }}
      </button>
      <button v-if="entry" type="button" class="min-h-[44px] w-full rounded-xl px-4 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-900/20"
        :disabled="saving" @click="emit('remove')">
        Quitar del menú
      </button>
    </template>
  </BaseBottomSheet>

  <MenuRecipePickerSheet v-if="pickerOpen" :recipes="mainRecipeOptions" :meal="mealType"
    :meal-label="MEAL_LABELS[mealType]" @close="pickerOpen = false" @select="chooseMainRecipe" />
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import MenuRecipePickerSheet from '@/views/shopping/components/MenuRecipePickerSheet.vue';
import type { IMealPlanEntry, IMealPlanEntryPayload, IRecipe, IRecipeIngredient, MealType } from '@/interfaces/IShopping';
import { formatDayMonth } from '@/utils/shoppingFormat';

type EntryKind = 'recipe' | 'leftover' | 'eat_out' | 'free';
type EntryStatus = 'planned' | 'cooked' | 'leftover' | 'ate_out' | 'skipped';

const KIND_OPTIONS: { value: EntryKind; label: string }[] = [
  { value: 'recipe', label: 'Receta' },
  { value: 'leftover', label: 'Sobras' },
  { value: 'eat_out', label: 'Comer fuera' },
  { value: 'free', label: 'Libre' }
];

const STATUS_OPTIONS: { value: EntryStatus; label: string }[] = [
  { value: 'planned', label: 'Pendiente' },
  { value: 'cooked', label: 'Cociné' },
  { value: 'leftover', label: 'Comí sobras' },
  { value: 'ate_out', label: 'Comí fuera' },
  { value: 'skipped', label: 'No cociné' }
];

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Desayuno',
  lunch: 'Almuerzo',
  dinner: 'Cena'
};

const props = defineProps<{
  entry: IMealPlanEntry | null;
  allEntries: IMealPlanEntry[];
  planDate: string;
  mealType: MealType;
  householdSize: number;
  recipes: IRecipe[];
  saving: boolean;
  serverErrors: Record<string, string>;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'save', payload: IMealPlanEntryPayload): void;
  (e: 'remove'): void;
}>();

const kind = ref<EntryKind>((props.entry?.kind as EntryKind | undefined) ?? 'recipe');
const status = ref<EntryStatus>((props.entry?.status as EntryStatus | undefined) ?? 'planned');
const recipeId = ref<number>(props.entry?.recipe_id ?? 0);
const drinkRecipeId = ref<number>(props.entry?.drink_recipe_id ?? 0);
const servings = ref<number>(props.entry?.kind === 'recipe' || props.entry?.kind === 'leftover' ? props.entry.servings : props.householdSize);
const cookServings = ref<number>(props.entry?.kind === 'recipe' ? props.entry.cook_servings : props.householdSize);
const leftoverSourceId = ref<number>(props.entry?.leftover_of_entry_id ?? 0);
const notes = ref(props.entry?.notes ?? '');
const localErrors = ref<Record<string, string>>({});
const pickerOpen = ref(false);

const title = computed(() => `${formatDayMonth(props.planDate)} · ${MEAL_LABELS[props.mealType]}`);
const description = computed(() => 'Qué se come, para cuántas personas y si deja sobras.');

const errorFor = (field: string) => localErrors.value[field] ?? props.serverErrors[field];

const compatibleRecipes = computed(() =>
  props.recipes.filter((recipe) => recipe.meal_types.includes(props.mealType))
);

const mainRecipeOptions = computed(() => {
  const mains = compatibleRecipes.value.filter((recipe) => recipe.course !== 'drink');
  const selected = compatibleRecipes.value.find(
    (recipe) => recipe.id === Number(recipeId.value) && recipe.course !== 'drink'
  );

  return selected && !mains.some((recipe) => recipe.id === selected.id) ? [...mains, selected] : mains;
});

const drinkRecipeOptions = computed(() => {
  const drinks = compatibleRecipes.value.filter(
    (recipe) => recipe.course === 'drink' && recipe.id !== Number(recipeId.value)
  );
  const selected = compatibleRecipes.value.find(
    (recipe) => recipe.id === Number(drinkRecipeId.value) && recipe.course === 'drink'
  );

  return selected && !drinks.some((recipe) => recipe.id === selected.id) ? [...drinks, selected] : drinks;
});

const selectedRecipe = computed(() =>
  compatibleRecipes.value.find((recipe) => recipe.id === Number(recipeId.value)) ?? null
);

const selectedDrinkRecipe = computed(() =>
  compatibleRecipes.value.find((recipe) => recipe.id === Number(drinkRecipeId.value)) ?? null
);

const chooseMainRecipe = (recipe: IRecipe) => {
  recipeId.value = recipe.id;
  if (Number(drinkRecipeId.value) === recipe.id) drinkRecipeId.value = 0;
  pickerOpen.value = false;
};

const ingredientLabel = (ingredient: IRecipeIngredient): string => {
  const optional = ingredient.is_optional ? ' (opcional)' : '';

  return `${ingredient.product_name ?? 'Producto'} · ${ingredient.quantity} ${ingredient.unit}${optional}`;
};

const leftoverServings = computed(() => Math.max(0, Number(cookServings.value) - Number(servings.value)));

const availableSources = computed(() =>
  props.allEntries
    .filter((entry) => entry.kind === 'recipe' && entry.recipe !== null && entry.plan_date < props.planDate)
    .map((entry) => {
      const used = props.allEntries
        .filter((candidate) => candidate.kind === 'leftover'
          && candidate.leftover_of_entry_id === entry.id
          && candidate.id !== props.entry?.id)
        .reduce((sum, candidate) => sum + candidate.servings, 0);
      const available = entry.cook_servings - entry.servings - used;

      return {
        entry,
        available,
        label: `${formatDayMonth(entry.plan_date)} · ${MEAL_LABELS[entry.meal_type]} · ${entry.recipe?.name ?? 'Receta'}`
      };
    })
    .filter((source) => source.available > 0)
);

const confirm = () => {
  const errors: Record<string, string> = {};

  if (kind.value === 'recipe') {
    if (!recipeId.value) errors.recipe_id = 'Elige una receta.';
    if (drinkRecipeId.value && Number(drinkRecipeId.value) === Number(recipeId.value)) {
      errors.drink_recipe_id = 'El acompañamiento no puede ser la misma receta.';
    }
    if (Number(servings.value) < 1) errors.servings = 'Indica al menos una porción.';
    if (Number(cookServings.value) < Number(servings.value)) {
      errors.cook_servings = 'No puedes cocinar menos de lo que se come.';
    }
  }

  if (kind.value === 'leftover') {
    if (!leftoverSourceId.value) errors.leftover_of_entry_id = 'Elige la comida de origen.';
    if (Number(servings.value) < 1) errors.servings = 'Indica al menos una porción.';
    const source = availableSources.value.find((candidate) => candidate.entry.id === leftoverSourceId.value);
    if (leftoverSourceId.value && source && Number(servings.value) > source.available) {
      errors.servings = `Solo quedan ${source.available} porciones de sobras.`;
    }
  }

  localErrors.value = errors;
  if (Object.keys(errors).length > 0) return;

  if (kind.value === 'recipe') {
    emit('save', {
      plan_date: props.planDate,
      meal_type: props.mealType,
      kind: 'recipe',
      recipe_id: recipeId.value,
      drink_recipe_id: drinkRecipeId.value || null,
      status: status.value,
      servings: Number(servings.value),
      cook_servings: Number(cookServings.value),
      notes: notes.value || null
    });
    return;
  }

  if (kind.value === 'leftover') {
    emit('save', {
      plan_date: props.planDate,
      meal_type: props.mealType,
      kind: 'leftover',
      leftover_of_entry_id: leftoverSourceId.value,
      status: status.value,
      servings: Number(servings.value),
      cook_servings: 0,
      notes: notes.value || null
    });
    return;
  }

  emit('save', {
    plan_date: props.planDate,
    meal_type: props.mealType,
    kind: kind.value,
    status: status.value,
    servings: 0,
    cook_servings: 0,
    notes: notes.value || null
  });
};
</script>
