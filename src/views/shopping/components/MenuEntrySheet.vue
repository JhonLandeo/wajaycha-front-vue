<template>
  <BaseBottomSheet :title="title" :description="description" @close="emit('close')">
    <div class="space-y-4 pb-2">
      <div class="flex flex-wrap gap-2">
        <Button v-for="option in KIND_OPTIONS" :key="option.value" type="button" size="sm"
          :variant="kind === option.value ? 'soft' : 'outline'"
          :pressed="kind === option.value" @click="kind = option.value">
          {{ option.label }}
        </Button>
      </div>

      <template v-if="kind === 'recipe'">
        <div v-if="mainRecipeOptions.length === 0" class="rounded-xl bg-surface-raised p-3 text-xs text-ink-muted">
          No hay platos principales para esta comida. Agrega uno en Recetas.
        </div>
        <template v-else>
          <Field label="Receta" :error="errorFor('recipe_id')">
            <template #default>
              <button type="button"
                class="form-input mt-1.5 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl text-left text-sm"
                :class="{ 'border-danger': errorFor('recipe_id') }" @click="pickerOpen = true">
                <span class="min-w-0 truncate">{{ selectedRecipe?.name ?? 'Elegir receta' }}</span>
                <span class="shrink-0 text-xs font-bold text-action-strong">
                  {{ selectedRecipe ? 'Cambiar' : 'Elegir' }}
                </span>
              </button>
            </template>
          </Field>

          <Field label="Bebida (opcional)" input-id="entry-drink" :error="errorFor('drink_recipe_id')">
            <template #default="{ id, describedBy, invalid }">
              <select :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                v-model.number="drinkRecipeId"
                class="form-input mt-1.5 min-h-11 w-full rounded-xl text-sm">
                <option :value="0">Sin bebida</option>
                <option v-for="recipe in drinkRecipeOptions" :key="recipe.id" :value="recipe.id">{{ recipe.name }}</option>
              </select>
            </template>
          </Field>

          <div v-if="selectedRecipe || selectedDrinkRecipe" class="space-y-2">
            <div v-if="selectedRecipe" class="rounded-xl bg-surface-raised p-3">
              <p class="flex flex-wrap items-center gap-1.5 text-2xs font-bold uppercase tracking-wider text-ink-faint">
                <span>Ingredientes · {{ selectedRecipe.name }}</span>
                <span v-if="selectedRecipe.origin === 'ai'"
                  class="rounded-full bg-ai/10 px-1.5 py-0.5 text-2xs tracking-wide text-ai">
                  ✦ IA
                </span>
              </p>
              <ul class="mt-1.5 space-y-1">
                <li v-for="ingredient in selectedRecipe.ingredients ?? []"
                  :key="`main-${ingredient.product_id}-${ingredient.unit}`"
                  class="text-xs text-ink-soft">
                  {{ ingredientLabel(ingredient) }}
                </li>
              </ul>
            </div>
            <div v-if="selectedDrinkRecipe" class="rounded-xl bg-surface-raised p-3">
              <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">
                Ingredientes · {{ selectedDrinkRecipe.name }}
              </p>
              <ul class="mt-1.5 space-y-1">
                <li v-for="ingredient in selectedDrinkRecipe.ingredients ?? []"
                  :key="`drink-${ingredient.product_id}-${ingredient.unit}`"
                  class="text-xs text-ink-soft">
                  {{ ingredientLabel(ingredient) }}
                </li>
              </ul>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <Field label="Porciones a comer" :error="errorFor('servings')">
              <template #default="{ id, describedBy, invalid }">
                <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                  v-model.number="servings" type="number" min="1" max="20"
                  class="form-input mt-1.5 min-h-11 w-full rounded-xl text-sm" />
              </template>
            </Field>
            <Field label="Porciones a cocinar" :error="errorFor('cook_servings')">
              <template #default="{ id, describedBy, invalid }">
                <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                  v-model.number="cookServings" type="number" min="1" max="50"
                  class="form-input mt-1.5 min-h-11 w-full rounded-xl text-sm" />
              </template>
            </Field>
          </div>

          <p v-if="leftoverServings > 0" class="rounded-xl bg-warning/10 p-3 text-xs font-semibold text-warning">
            Cocinas {{ leftoverServings }} {{ leftoverServings === 1 ? 'porción extra' : 'porciones extra' }}.
            Puedes usarlas en otra comida como sobras.
          </p>
        </template>
      </template>

      <template v-else-if="kind === 'leftover'">
        <div v-if="leftoverSourcesLoading" role="status" class="rounded-xl bg-surface-raised p-3 text-xs text-ink-muted">
          Buscando sobras disponibles…
        </div>
        <div v-else-if="leftoverSourcesError" role="alert" class="rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger">
          {{ leftoverSourcesError }}
        </div>
        <div v-else-if="availableSources.length === 0" class="rounded-xl bg-surface-raised p-3 text-xs text-ink-muted">
          No hay comidas anteriores con sobras disponibles.
        </div>
        <template v-else>
          <Field label="Comida de origen" input-id="entry-leftover-source" :error="errorFor('leftover_of_entry_id')">
            <template #default="{ id, describedBy, invalid }">
              <select :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                v-model.number="leftoverSourceId"
                class="form-input mt-1.5 min-h-11 w-full rounded-xl text-sm">
                <option :value="0">Elegir comida</option>
                <option v-for="source in availableSources" :key="source.id" :value="source.id">
                  {{ sourceLabel(source) }} ({{ source.available_servings }} disp.)
                </option>
              </select>
            </template>
          </Field>

          <Field label="Porciones de sobras" :error="errorFor('servings')">
            <template #default="{ id, describedBy, invalid }">
              <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                v-model.number="servings" type="number" min="1" :max="maxLeftoverServings"
                class="form-input mt-1.5 min-h-11 w-full rounded-xl text-sm" />
            </template>
          </Field>
        </template>
      </template>

      <div v-if="entry">
        <p class="text-sm font-semibold text-ink-soft">¿Qué pasó?</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <Button v-for="option in STATUS_OPTIONS" :key="option.value" type="button" size="sm"
            :variant="status === option.value ? 'soft' : 'outline'"
            :pressed="status === option.value" @click="status = option.value">
            {{ option.label }}
          </Button>
        </div>
      </div>

      <Field label="Nota (opcional)">
        <template #default="{ id, describedBy }">
          <input :id="id" :aria-describedby="describedBy" v-model="notes" type="text" maxlength="255"
            class="form-input mt-1.5 min-h-11 w-full rounded-xl text-sm" />
        </template>
      </Field>
    </div>

    <template #actions>
      <Button type="button" block :disabled="saveDisabled" @click="confirm">
        {{ saving ? 'Guardando…' : 'Guardar comida' }}
      </Button>
      <Button v-if="entry" variant="danger-outline" block :disabled="saving" @click="emit('remove')">
        Quitar del menú
      </Button>
    </template>
  </BaseBottomSheet>

  <MenuRecipePickerSheet v-if="pickerOpen" :recipes="mainRecipeOptions" :meal="mealType"
    :meal-label="MEAL_LABELS[mealType]" @close="pickerOpen = false" @select="chooseMainRecipe" />
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import Field from '@/components/Field.vue';
import MenuRecipePickerSheet from '@/views/shopping/components/MenuRecipePickerSheet.vue';
import type {
  IMealPlanEntry,
  IMealPlanEntryPayload,
  IMealPlanLeftoverSource,
  IRecipe,
  IRecipeIngredient,
  MealType
} from '@/interfaces/IShopping';
import { formatDayMonth } from '@/utils/shoppingFormat';
import Button from "@/components/Button.vue";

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
  planDate: string;
  mealType: MealType;
  householdSize: number;
  recipes: IRecipe[];
  leftoverSources: IMealPlanLeftoverSource[];
  leftoverSourcesLoading: boolean;
  leftoverSourcesError: string | null;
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
  props.leftoverSources.filter((source) => source.available_servings > 0)
);

const sourceLabel = (source: IMealPlanLeftoverSource): string =>
  `${formatDayMonth(source.plan_date)} · ${source.meal_type_label} · ${source.recipe_name ?? 'Receta'}`;

const selectedSource = computed(() =>
  availableSources.value.find((source) => source.id === Number(leftoverSourceId.value)) ?? null
);

const maxLeftoverServings = computed(() => selectedSource.value?.available_servings ?? 20);

const saveDisabled = computed(() =>
  props.saving || (kind.value === 'leftover' && availableSources.value.length === 0)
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
    const source = selectedSource.value;
    if (leftoverSourceId.value && source && Number(servings.value) > source.available_servings) {
      errors.servings = `Solo quedan ${source.available_servings} porciones de sobras.`;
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
