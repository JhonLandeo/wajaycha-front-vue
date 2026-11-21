<template>
  <section>
    <ShoppingLibraryNav />

    <div class="mb-3 flex items-center justify-between gap-3">
      <h2 class="text-lg font-bold text-ink">Recetas</h2>
      <Button type="button" class="min-h-11" @click="openAdd">Agregar receta</Button>
    </div>

    <div v-if="recipes.length > 0" class="mb-3 flex flex-wrap items-end gap-2">
      <Field label="Buscar" input-id="recipe-search" class="min-w-0 flex-1">
        <template #default="{ id }">
          <input :id="id" v-model="query" type="search" class="form-input"
            placeholder="Nombre o ingrediente" />
        </template>
      </Field>
      <Field label="Comida" input-id="recipe-meal-filter" class="w-full sm:w-48">
        <template #default="{ id }">
          <BaseSelect :input-id="id" v-model="mealFilter" :options="MEAL_OPTIONS"
            aria-label="Filtrar por comida" />
        </template>
      </Field>
      <Field label="Origen" input-id="recipe-origin-filter" class="w-full sm:w-44">
        <template #default="{ id }">
          <BaseSelect :input-id="id" v-model="originFilter" :options="ORIGIN_OPTIONS"
            aria-label="Filtrar por origen" />
        </template>
      </Field>
    </div>

    <div v-if="loading && recipes.length === 0" role="status" aria-label="Cargando las recetas" class="space-y-3 animate-pulse">
      <div class="h-24 rounded-xl bg-surface-hover"></div>
      <div class="h-24 rounded-xl bg-surface-hover"></div>
    </div>

    <div v-else-if="error" role="alert" class="card p-4">
      <p class="text-sm text-danger">{{ error }}</p>
      <Button variant="outline" type="button" class="mt-3 min-h-11" @click="load">Reintentar</Button>
    </div>

    <div v-else-if="recipes.length === 0" class="card p-6 text-center">
      <p class="text-base font-bold text-ink">Todavía no hay recetas</p>
      <p class="mt-1 text-sm text-ink-muted">
        Agrega una receta propia o usa el catálogo compartido.
      </p>
      <Button type="button" class="mt-4 min-h-11" @click="openAdd">Agregar mi primera receta</Button>
    </div>

    <ul v-else-if="filteredRecipes.length > 0" class="space-y-3">
      <li v-for="recipe in filteredRecipes" :key="recipe.id" class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <MealThumb :meal="recipe.meal_types[0] ?? 'lunch'" :title="recipe.name" :image-url="recipe.image_url" size="md" />
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-base font-bold text-ink">{{ recipe.name }}</h3>
              <span v-if="recipe.is_global"
                class="rounded-full bg-surface-hover px-2 py-0.5 text-2xs font-bold uppercase tracking-wider text-ink-muted bg-surface-hover text-ink-soft">
                Catálogo
              </span>
              <span v-else-if="recipe.origin === 'ai'"
                class="rounded-full bg-ai/10 px-2 py-0.5 text-2xs font-bold uppercase tracking-wider text-ai bg-ai/10 text-ai">
                Propuesta IA
              </span>
              <span v-else
                class="rounded-full bg-info/10 px-2 py-0.5 text-2xs font-bold uppercase tracking-wider text-info bg-info/10 text-info">
                Propia
              </span>
              <span v-if="!(recipe.is_enabled ?? recipe.is_active)"
                class="rounded-full bg-warning/10 px-2 py-0.5 text-2xs font-bold uppercase tracking-wider text-warning bg-warning/10 text-warning">
                Inactiva
              </span>
            </div>
            <p class="mt-1 text-xs text-ink-muted">
              {{ recipe.meal_types.map(mealLabel).join(' · ') }}
              <span class="text-ink-faint">|</span>
              {{ recipe.base_servings }} {{ recipe.base_servings === 1 ? 'porción' : 'porciones' }}
              <template v-if="recipe.prep_minutes"> · {{ recipe.prep_minutes }} min</template>
              <span class="text-ink-faint">|</span>
              {{ recipe.ingredients.length }} {{ recipe.ingredients.length === 1 ? 'ingrediente' : 'ingredientes' }}
            </p>
            <p class="mt-1 truncate text-xs text-ink-faint">
              {{ recipe.ingredients.map((ingredient) => ingredient.product_name).filter(Boolean).join(', ') }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" @click="openEdit(recipe)">Editar</Button>
            <IconButton label="Más acciones" icon="hi-dots-horizontal" variant="ghost"
              @click="actionsFor = recipe" />
          </div>
        </div>
      </li>
    </ul>

    <div v-else class="card p-6 text-center">
      <p class="text-base font-bold text-ink">No encontramos recetas</p>
      <p class="mt-1 text-sm text-ink-muted">Prueba con otro nombre o cambia la comida.</p>
      <Button variant="outline" class="mt-4" @click="clearFilters">Limpiar filtros</Button>
    </div>

    <RecipeForm v-if="formOpen" :recipe="editing" :products="catalogue.products.value"
      :catalogue-loading="catalogue.loading.value" :catalogue-error="catalogue.error.value"
      :saving="saving" :server-errors="formErrors" :ai-draft="aiDraft" :ai-loading="aiLoading"
      :ai-error="aiError" @close="formOpen = false" @retry="catalogue.load"
      @save="onSave" @draft="draftRecipe" />

    <ConfirmDeleteSheet v-if="deleting" :title="`¿Eliminar la receta ${deleting.name}?`"
      description="La receta y sus ingredientes se borran. No se puede deshacer." :busy="saving"
      @close="deleting = null" @confirm="onConfirmDelete" />

    <BaseBottomSheet v-if="actionsFor" :title="`Acciones de ${actionsFor.name}`" @close="actionsFor = null">
      <div class="flex flex-col gap-2">
        <Button variant="outline" block @click="runRecipeAction(toggleEnabled)">
          {{ (actionsFor.is_enabled ?? actionsFor.is_active) ? 'Desactivar' : 'Activar' }}
        </Button>
        <Button v-if="!actionsFor.is_global" variant="danger-outline" block
          @click="runRecipeAction(requestDelete)">
          Eliminar
        </Button>
      </div>
    </BaseBottomSheet>
  </section>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useProductCatalogue } from '@/composables/useProductCatalogue';
import RecipeRepository from '@/repositories/RecipeRepository';
import { validationErrorsOf } from '@/utils/apiErrors';
import { matchesSearch } from '@/utils/shoppingFormat';
import type { IRecipe, IRecipeDraft, IRecipePayload, MealType } from '@/interfaces/IShopping';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import BaseSelect from '@/components/BaseSelect.vue';
import ConfirmDeleteSheet from '@/views/shopping/components/ConfirmDeleteSheet.vue';
import Field from '@/components/Field.vue';
import IconButton from '@/components/IconButton.vue';
import MealThumb from '@/views/shopping/components/MealThumb.vue';
import RecipeForm from '@/views/shopping/components/RecipeForm.vue';
import ShoppingLibraryNav from '@/views/shopping/components/ShoppingLibraryNav.vue';
import Button from "@/components/Button.vue";

const toast = useToast();
const catalogue = useProductCatalogue();

const recipes = ref<IRecipe[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const formOpen = ref(false);
const editing = ref<IRecipe | null>(null);
const deleting = ref<IRecipe | null>(null);
const actionsFor = ref<IRecipe | null>(null);
const query = ref('');
const mealFilter = ref<MealType | 'all'>('all');
const originFilter = ref<'all' | 'own' | 'catalog' | 'ai'>('all');
const saving = ref(false);
const formErrors = ref<Record<string, string>>({});
const aiDraft = ref<IRecipeDraft | null>(null);
const aiLoading = ref(false);
const aiError = ref<string | null>(null);

const mealLabel = (meal: MealType) => ({
  breakfast: 'Desayuno',
  lunch: 'Almuerzo',
  dinner: 'Cena'
})[meal];

const MEAL_OPTIONS: { value: MealType | 'all'; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];

const ORIGIN_OPTIONS: { value: 'all' | 'own' | 'catalog' | 'ai'; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'own', label: 'Propias' },
  { value: 'catalog', label: 'Catálogo' },
  { value: 'ai', label: 'IA' }
];

const filteredRecipes = computed(() => {
  const meal = mealFilter.value;
  const origin = originFilter.value;

  return recipes.value.filter((recipe) => {
    if (meal !== 'all' && !recipe.meal_types.includes(meal)) return false;
    if (origin === 'own' && (recipe.is_global || recipe.origin === 'ai')) return false;
    if (origin === 'catalog' && !recipe.is_global) return false;
    if (origin === 'ai' && (recipe.is_global || recipe.origin !== 'ai')) return false;
    if (query.value.trim() === '') return true;

    const haystack = [
      recipe.name,
      ...recipe.ingredients.map((ingredient) => ingredient.product_name ?? '')
    ].join(' ');

    return matchesSearch(haystack, query.value);
  });
});

const clearFilters = () => {
  query.value = '';
  mealFilter.value = 'all';
  originFilter.value = 'all';
};

const load = async () => {
  loading.value = true;
  error.value = null;

  try {
    const { data } = await RecipeRepository.index(true);
    recipes.value = data.data;
  } catch {
    recipes.value = [];
    error.value = 'No pudimos cargar tus recetas.';
  } finally {
    loading.value = false;
  }
};

const openAdd = () => {
  editing.value = null;
  formErrors.value = {};
  aiDraft.value = null;
  aiError.value = null;
  formOpen.value = true;
};

const openEdit = (recipe: IRecipe) => {
  editing.value = recipe;
  formErrors.value = {};
  aiDraft.value = null;
  aiError.value = null;
  formOpen.value = true;
};

const runRecipeAction = (action: (recipe: IRecipe) => void) => {
  const recipe = actionsFor.value;
  actionsFor.value = null;
  if (recipe) action(recipe);
};

const requestDelete = (recipe: IRecipe) => {
  deleting.value = recipe;
};

const toggleEnabled = async (recipe: IRecipe) => {
  const enabled = !(recipe.is_enabled ?? recipe.is_active);

  try {
    await RecipeRepository.setEnabled(recipe.id, enabled);
    toast.success(enabled ? 'Receta activada' : 'Receta desactivada para la IA');
    await load();
  } catch {
    toast.error('No pudimos cambiar el estado de la receta');
  }
};

const draftRecipe = async (idea: string, usePantry: boolean) => {
  if (aiLoading.value) return;

  aiLoading.value = true;
  aiError.value = null;
  aiDraft.value = null;

  try {
    const { data } = await RecipeRepository.draft(idea, usePantry);
    await catalogue.load();
    aiDraft.value = data.data;
  } catch {
    aiError.value = 'No pudimos generar la receta. Intenta con otra idea.';
  } finally {
    aiLoading.value = false;
  }
};

const onSave = async (payload: IRecipePayload) => {
  if (saving.value) return;

  saving.value = true;
  formErrors.value = {};

  const wasGlobal = editing.value?.is_global ?? false;

  try {
    if (editing.value) {
      await RecipeRepository.update(editing.value.id, payload);
      toast.success(wasGlobal ? 'Copia creada en tu recetario' : 'Receta actualizada');
    } else {
      await RecipeRepository.store(payload);
      toast.success('Receta agregada');
    }

    formOpen.value = false;
    await load();
  } catch (e) {
    const fields = validationErrorsOf(e);
    formErrors.value = fields;
    if (Object.keys(fields).length === 0) {
      toast.error('No pudimos guardar la receta');
    }
  } finally {
    saving.value = false;
  }
};

const onConfirmDelete = async () => {
  if (!deleting.value || saving.value) return;

  saving.value = true;

  try {
    await RecipeRepository.remove(deleting.value.id);
    toast.success('Receta eliminada');
    deleting.value = null;
    await load();
  } catch {
    toast.error('No pudimos eliminar la receta');
  } finally {
    saving.value = false;
  }
};

onMounted(load);
</script>
