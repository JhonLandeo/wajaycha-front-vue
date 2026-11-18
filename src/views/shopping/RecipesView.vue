<template>
  <section>
    <div class="mb-3 flex items-center justify-between gap-3">
      <h2 class="text-lg font-bold text-gray-900 dark:text-neutral-100">Recetas</h2>
      <button type="button" class="btn-primary min-h-[44px]" @click="openAdd">Agregar receta</button>
    </div>

    <div v-if="loading && recipes.length === 0" role="status" aria-label="Cargando las recetas" class="space-y-3 animate-pulse">
      <div class="h-24 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
      <div class="h-24 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
    </div>

    <div v-else-if="error" role="alert" class="card p-4">
      <p class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="load">Reintentar</button>
    </div>

    <div v-else-if="recipes.length === 0" class="card p-6 text-center">
      <p class="text-base font-bold text-gray-900 dark:text-neutral-100">Todavía no hay recetas</p>
      <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
        Agrega una receta propia o usa el catálogo compartido.
      </p>
      <button type="button" class="btn-primary mt-4 min-h-[44px]" @click="openAdd">Agregar mi primera receta</button>
    </div>

    <ul v-else class="space-y-3">
      <li v-for="recipe in recipes" :key="recipe.id" class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <MealThumb :meal="recipe.meal_types[0] ?? 'lunch'" :title="recipe.name" :image-url="recipe.image_url" size="md" />
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-base font-bold text-gray-900 dark:text-neutral-100">{{ recipe.name }}</h3>
              <span v-if="recipe.is_global"
                class="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:bg-neutral-700 dark:text-neutral-300">
                Catálogo
              </span>
              <span v-else-if="recipe.origin === 'ai'"
                class="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                Propuesta IA
              </span>
              <span v-else
                class="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
                Propia
              </span>
              <span v-if="!(recipe.is_enabled ?? recipe.is_active)"
                class="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                Inactiva
              </span>
            </div>
            <p class="mt-1 text-xs text-gray-500 dark:text-neutral-400">
              {{ recipe.meal_types.map(mealLabel).join(' · ') }}
              <span class="text-gray-300">|</span>
              {{ recipe.base_servings }} {{ recipe.base_servings === 1 ? 'porción' : 'porciones' }}
              <template v-if="recipe.prep_minutes"> · {{ recipe.prep_minutes }} min</template>
              <span class="text-gray-300">|</span>
              {{ recipe.ingredients.length }} {{ recipe.ingredients.length === 1 ? 'ingrediente' : 'ingredientes' }}
            </p>
            <p class="mt-1 truncate text-xs text-gray-400">
              {{ recipe.ingredients.map((ingredient) => ingredient.product_name).filter(Boolean).join(', ') }}
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn-outline min-h-[40px] px-3 text-xs" @click="toggleEnabled(recipe)">
              {{ (recipe.is_enabled ?? recipe.is_active) ? 'Desactivar' : 'Activar' }}
            </button>
            <button type="button" class="btn-outline min-h-[40px] px-3 text-xs" @click="openEdit(recipe)">Editar</button>
            <button v-if="!recipe.is_global" type="button"
              class="min-h-[40px] rounded-xl border border-red-200 px-3 text-xs font-bold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/20"
              @click="deleting = recipe">Eliminar</button>
          </div>
        </div>
      </li>
    </ul>

    <RecipeForm v-if="formOpen" :recipe="editing" :products="catalogue.products.value"
      :catalogue-loading="catalogue.loading.value" :catalogue-error="catalogue.error.value"
      :saving="saving" :server-errors="formErrors" :ai-draft="aiDraft" :ai-loading="aiLoading"
      :ai-error="aiError" @close="formOpen = false" @retry="catalogue.load"
      @save="onSave" @draft="draftRecipe" />

    <ConfirmDeleteSheet v-if="deleting" :title="`¿Eliminar la receta ${deleting.name}?`"
      description="La receta y sus ingredientes se borran. No se puede deshacer." :busy="saving"
      @close="deleting = null" @confirm="onConfirmDelete" />
  </section>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useProductCatalogue } from '@/composables/useProductCatalogue';
import RecipeRepository from '@/repositories/RecipeRepository';
import { validationErrorsOf } from '@/utils/apiErrors';
import type { IRecipe, IRecipeDraft, IRecipePayload, MealType } from '@/interfaces/IShopping';
import ConfirmDeleteSheet from '@/views/shopping/components/ConfirmDeleteSheet.vue';
import MealThumb from '@/views/shopping/components/MealThumb.vue';
import RecipeForm from '@/views/shopping/components/RecipeForm.vue';

const toast = useToast();
const catalogue = useProductCatalogue();

const recipes = ref<IRecipe[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const formOpen = ref(false);
const editing = ref<IRecipe | null>(null);
const deleting = ref<IRecipe | null>(null);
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
