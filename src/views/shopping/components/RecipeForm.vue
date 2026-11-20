<template>
  <ModalDialog :title="recipe ? 'Editar receta' : 'Agregar receta'" size="md" :loading="saving"
    @close="emit('close')" @ok="onSave">
    <template #body>
      <div v-if="catalogueLoading" role="status" class="py-4 text-sm text-ink-muted">
        Cargando productos…
      </div>
      <div v-else-if="catalogueError" class="py-4">
        <p role="alert" class="text-sm text-danger">{{ catalogueError }}</p>
        <Button variant="outline" type="button" class="mt-3 min-h-11" @click="emit('retry')">Reintentar</Button>
      </div>

      <div v-else class="space-y-5">
        <p v-if="recipe?.is_global" class="rounded-xl bg-info/10 p-3 text-xs font-semibold text-info">
          Estás editando una receta del catálogo. Al guardar se crea una copia tuya; el catálogo compartido no cambia.
        </p>

        <div v-if="!recipe" class="rounded-xl border border-action/30 bg-action/5 p-3">
          <p class="text-sm font-bold text-ink">Crear con IA</p>
          <p class="text-xs text-ink-muted">
            Describe una idea; la IA completa ingredientes y preparación. Luego puedes editarlos.
          </p>
          <div class="mt-2 flex flex-col gap-2 sm:flex-row">
            <input v-model="aiIdea" type="text" maxlength="300"
              placeholder="Ej. algo con pollo y verduras para el almuerzo"
              class="form-input min-h-11 min-w-0 flex-1 rounded-xl text-sm" :disabled="aiLoading"
              @keyup.enter.prevent="emit('draft', aiIdea.trim(), aiUsePantry)" />
            <Button type="button" class="min-h-11 w-full shrink-0 rounded-xl px-3 text-xs font-bold disabled:opacity-50 sm:w-auto" :disabled="aiLoading" @click="emit('draft', aiIdea.trim(), aiUsePantry)">
              {{ aiLoading ? 'Generando…' : 'Generar' }}
            </Button>
          </div>
          <label class="mt-2 flex items-start gap-2 text-xs text-ink-soft">
            <input v-model="aiUsePantry" type="checkbox" class="mt-0.5 h-4 w-4 rounded border-line-strong text-action-strong focus:ring-action" />
            <span>Usar mi despensa para esta idea. Déjalo desmarcado para respetar la receta tradicional.</span>
          </label>
          <p v-if="aiError" role="alert" class="mt-2 text-xs text-danger">{{ aiError }}</p>
        </div>

        <Field label="Nombre" input-id="recipe-name" :error="errorFor('name')">
          <template #default="{ id, describedBy, invalid }">
            <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
              v-model="name" type="text" maxlength="120" placeholder="Arroz con pollo"
              class="form-input min-h-11 w-full rounded-xl text-sm" />
          </template>
        </Field>

        <Field label="Imagen (URL)" input-id="recipe-image" :error="errorFor('image_url')"
          hint="Opcional. Se usa como portada en el menú y el recetario.">
          <template #default="{ id, describedBy, invalid }">
            <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
              v-model="imageUrl" type="url" maxlength="2048" placeholder="https://..."
              class="form-input min-h-11 w-full rounded-xl text-sm" />
          </template>
        </Field>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Porciones base" :error="errorFor('base_servings')">
            <template #default="{ id, describedBy, invalid }">
              <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                v-model.number="baseServings" type="number" min="1" max="20"
                class="form-input mt-1.5 min-h-11 w-full rounded-xl text-sm" />
            </template>
          </Field>
          <Field label="Tiempo (min)" :error="errorFor('prep_minutes')">
            <template #default="{ id, describedBy, invalid }">
              <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                v-model.number="prepMinutes" type="number" min="1" max="240"
                class="form-input mt-1.5 min-h-11 w-full rounded-xl text-sm" />
            </template>
          </Field>
        </div>

        <div>
          <p class="text-sm font-semibold text-ink-soft">Cocina</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <Button v-for="option in CUISINE_OPTIONS" :key="option.value" type="button" size="sm"
              :variant="cuisineValue === option.value ? 'soft' : 'outline'" :pressed="cuisineValue === option.value" @click="cuisineValue = option.value">
              {{ option.label }}
            </Button>
          </div>
        </div>

        <div>
          <p class="text-sm font-semibold text-ink-soft">Tipo</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <Button v-for="course in COURSE_OPTIONS" :key="course.value" type="button" size="sm"
              :variant="courseValue === course.value ? 'soft' : 'outline'" :pressed="courseValue === course.value" @click="courseValue = course.value">
              {{ course.label }}
            </Button>
          </div>
        </div>

        <div>
          <p class="text-sm font-semibold text-ink-soft">Equipamiento</p>
          <p class="text-xs text-ink-muted">
            Solo se ofrecerá si tienes este equipamiento.
          </p>
          <div class="mt-2 flex flex-wrap gap-2">
            <Button v-for="equipment in EQUIPMENT_OPTIONS" :key="equipment.value" type="button" size="sm"
              :variant="requiredEquipment.includes(equipment.value) ? 'soft' : 'outline'" :pressed="requiredEquipment.includes(equipment.value)" @click="toggleEquipment(equipment.value)">
              {{ equipment.label }}
            </Button>
          </div>
        </div>

        <div>
          <p class="text-sm font-semibold text-ink-soft">Dieta</p>
          <p class="text-xs text-ink-muted">
            Vegetariano y vegano filtran; alto en proteína y ligero priorizan.
          </p>
          <div class="mt-2 flex flex-wrap gap-2">
            <Button v-for="tag in DIET_TAGS" :key="tag.value" type="button" size="sm"
              :variant="dietTags.includes(tag.value) ? 'soft' : 'outline'" :pressed="dietTags.includes(tag.value)" @click="toggleDietTag(tag.value)">
              {{ tag.label }}
            </Button>
          </div>
        </div>

        <div>
          <p class="text-sm font-semibold text-ink-soft">Comidas</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <Button v-for="meal in MEAL_OPTIONS" :key="meal.value" type="button" size="sm"
              :variant="mealTypes.includes(meal.value) ? 'soft' : 'outline'" :pressed="mealTypes.includes(meal.value)" @click="toggleMeal(meal.value)">
              {{ meal.label }}
            </Button>
          </div>
          <p v-if="errorFor('meal_types')" class="mt-1 text-xs text-danger">{{ errorFor('meal_types') }}</p>
        </div>

        <div>
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-semibold text-ink-soft">Ingredientes</p>
              <p class="text-xs text-ink-muted">Productos del catálogo, con cantidad y unidad.</p>
            </div>
            <Button variant="outline" type="button" class="w-full sm:w-auto" @click="addIngredient">
              Agregar ingrediente
            </Button>
          </div>

          <div class="mt-3 space-y-3">
            <div v-for="(ingredient, index) in ingredients" :key="ingredient.key"
              class="rounded-xl border border-line p-3">
              <div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_5.5rem_6rem_auto]">
                <label class="text-xs font-semibold text-ink-muted">
                  Producto
                  <select v-model.number="ingredient.product_id"
                    class="form-input mt-1 min-h-10 w-full rounded-lg text-sm"
                    :class="{ 'border-danger': errorFor(`ingredients.${index}.product_id`) }"
                    @change="syncUnit(ingredient)">
                    <option :value="0">Elegir producto</option>
                    <option v-for="product in products" :key="product.id" :value="product.id">{{ product.name }}</option>
                  </select>
                </label>
                <label class="text-xs font-semibold text-ink-muted">
                  Cantidad
                  <input v-model="ingredient.quantity" type="number" inputmode="decimal" step="any"
                    class="form-input mt-1 min-h-10 w-full rounded-lg text-sm"
                    :class="{ 'border-danger': errorFor(`ingredients.${index}.quantity`) }" />
                </label>
                <label class="text-xs font-semibold text-ink-muted">
                  Unidad
                  <select v-model="ingredient.unit" class="form-input mt-1 min-h-10 w-full rounded-lg text-sm"
                    :class="{ 'border-danger': errorFor(`ingredients.${index}.unit`) }">
                    <option v-for="unit in unitsFor(ingredient.product_id)" :key="unit" :value="unit">{{ unit }}</option>
                  </select>
                </label>
                <div class="flex items-end">
                  <button type="button" class="min-h-10 px-2 text-xs font-bold text-danger hover:underline"
                    :aria-label="`Quitar ingrediente ${index + 1}`" @click="removeIngredient(index)">
                    Quitar
                  </button>
                </div>
              </div>
              <label class="mt-2 inline-flex items-center gap-2 text-xs text-ink-muted">
                <input v-model="ingredient.is_optional" type="checkbox" class="h-4 w-4 accent-action" />
                Opcional
              </label>
              <template v-for="field in ['product_id', 'quantity', 'unit']" :key="field">
                <p v-if="errorFor(`ingredients.${index}.${field}`)" class="mt-1 text-xs text-danger">
                  {{ errorFor(`ingredients.${index}.${field}`) }}
                </p>
              </template>
            </div>
          </div>
          <p v-if="errorFor('ingredients')" class="mt-1 text-xs text-danger">{{ errorFor('ingredients') }}</p>
        </div>

        <Field label="Pasos (opcional)">
          <template #default="{ id, describedBy }">
            <textarea :id="id" :aria-describedby="describedBy" v-model="instructions" rows="4" maxlength="5000"
              placeholder="Describe cómo se prepara la receta."
              class="form-input mt-1.5 w-full rounded-xl text-sm"></textarea>
          </template>
        </Field>
      </div>
    </template>
  </ModalDialog>
</template>

<script lang="ts" setup>
import { reactive, ref, watch } from 'vue';
import ModalDialog from '@/components/ModalDialog.vue';
import type {
  IProduct,
  IRecipe,
  DietTag,
  IRecipeDraft,
  IRecipePayload,
  KitchenEquipment,
  MealType,
  RecipeCourse,
  RecipeCuisine,
  ShoppingUnit
} from '@/interfaces/IShopping';
import { SHOPPING_UNITS } from '@/utils/shoppingFormat';
import Button from "@/components/Button.vue";
import Field from "@/components/Field.vue";

const MEAL_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];

const COURSE_OPTIONS: { value: RecipeCourse; label: string }[] = [
  { value: 'main', label: 'Plato principal' },
  { value: 'drink', label: 'Bebida' },
  { value: 'side', label: 'Acompañamiento' }
];

const CUISINE_OPTIONS: { value: RecipeCuisine; label: string }[] = [
  { value: 'peruvian', label: 'Peruana' },
  { value: 'international', label: 'Internacional' }
];

const DIET_TAGS: { value: DietTag; label: string }[] = [
  { value: 'vegetarian', label: 'Vegetariano' },
  { value: 'vegan', label: 'Vegano' },
  { value: 'high_protein', label: 'Alto en proteína' },
  { value: 'light', label: 'Ligero' }
];

const EQUIPMENT_OPTIONS: { value: KitchenEquipment; label: string }[] = [
  { value: 'stove', label: 'Cocina' },
  { value: 'oven', label: 'Horno' },
  { value: 'blender', label: 'Licuadora' },
  { value: 'pressure_cooker', label: 'Olla a presión' },
  { value: 'microwave', label: 'Microondas' },
  { value: 'no_cook', label: 'Sin cocción' }
];

const MASS = new Set<ShoppingUnit>(['kg', 'g']);
const VOLUME = new Set<ShoppingUnit>(['l', 'ml']);

interface DraftIngredient {
  key: number;
  product_id: number;
  quantity: string;
  unit: ShoppingUnit;
  is_optional: boolean;
}

const props = defineProps<{
  recipe: IRecipe | null;
  products: IProduct[];
  catalogueLoading: boolean;
  catalogueError: string | null;
  saving: boolean;
  serverErrors: Record<string, string>;
  aiDraft: IRecipeDraft | null;
  aiLoading: boolean;
  aiError: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'retry'): void;
  (e: 'save', payload: IRecipePayload): void;
  (e: 'draft', idea: string, usePantry: boolean): void;
}>();

let nextKey = 1;

const name = ref(props.recipe?.name ?? '');
const baseServings = ref(props.recipe?.base_servings ?? 2);
const prepMinutes = ref<number | ''>(props.recipe?.prep_minutes ?? '');
const instructions = ref(props.recipe?.instructions ?? '');
const imageUrl = ref(props.recipe?.image_url ?? '');
const mealTypes = ref<MealType[]>([...(props.recipe?.meal_types ?? ['lunch'])]);
const courseValue = ref<RecipeCourse>(props.recipe?.course ?? 'main');
const cuisineValue = ref<RecipeCuisine>(props.recipe?.cuisine ?? 'peruvian');
const usedAi = ref(props.recipe?.origin === 'ai');
const aiIdea = ref('');
const aiUsePantry = ref(false);
const requiredEquipment = ref<KitchenEquipment[]>([...(props.recipe?.required_equipment ?? [])]);
const dietTags = ref<DietTag[]>([...(props.recipe?.diet_tags ?? [])]);
const ingredients = reactive<DraftIngredient[]>(
  props.recipe
    ? props.recipe.ingredients.map((ingredient) => ({
        key: nextKey++,
        product_id: ingredient.product_id,
        quantity: String(Number(ingredient.quantity)),
        unit: ingredient.unit,
        is_optional: ingredient.is_optional
      }))
    : [newIngredient()]
);

const localErrors = ref<Record<string, string>>({});

watch(
  () => props.aiDraft,
  (draft) => {
    if (draft === null) return;

    name.value = draft.name;
    baseServings.value = draft.base_servings;
    prepMinutes.value = draft.prep_minutes ?? '';
    instructions.value = draft.instructions;
    imageUrl.value = '';
    mealTypes.value = [...draft.meal_types];
    courseValue.value = draft.course;
    requiredEquipment.value = [...draft.required_equipment];
    dietTags.value = [...draft.diet_tags];
    ingredients.splice(0, ingredients.length, ...draft.ingredients.map((ingredient) => ({
      key: nextKey++,
      product_id: ingredient.product_id,
      quantity: String(Number(ingredient.quantity)),
      unit: ingredient.unit,
      is_optional: ingredient.is_optional
    })));
    usedAi.value = true;
  }
);

const errorFor = (field: string) => localErrors.value[field] ?? props.serverErrors[field];

const unitsFor = (productId: number): ShoppingUnit[] => {
  const product = props.products.find((candidate) => candidate.id === productId);
  if (!product) return SHOPPING_UNITS;

  return SHOPPING_UNITS.filter((unit) => {
    if (unit === product.unit) return true;
    if (MASS.has(unit) && MASS.has(product.unit as ShoppingUnit)) return true;
    if (VOLUME.has(unit) && VOLUME.has(product.unit as ShoppingUnit)) return true;
    return false;
  });
};

function newIngredient(): DraftIngredient {
  return { key: nextKey++, product_id: 0, quantity: '', unit: 'unidad', is_optional: false };
}

const syncUnit = (ingredient: DraftIngredient) => {
  const product = props.products.find((candidate) => candidate.id === ingredient.product_id);
  if (product && !unitsFor(product.id).includes(ingredient.unit)) {
    ingredient.unit = product.unit;
  }
};

const addIngredient = () => ingredients.push(newIngredient());

const removeIngredient = (index: number) => {
  ingredients.splice(index, 1);
};

const toggleDietTag = (tag: DietTag) => {
  dietTags.value = dietTags.value.includes(tag)
    ? dietTags.value.filter((candidate) => candidate !== tag)
    : [...dietTags.value, tag];
};

const toggleEquipment = (equipment: KitchenEquipment) => {
  requiredEquipment.value = requiredEquipment.value.includes(equipment)
    ? requiredEquipment.value.filter((candidate) => candidate !== equipment)
    : [...requiredEquipment.value, equipment];
};

const toggleMeal = (meal: MealType) => {
  mealTypes.value = mealTypes.value.includes(meal)
    ? mealTypes.value.filter((candidate) => candidate !== meal)
    : [...mealTypes.value, meal];
};

const validate = (): boolean => {
  const errors: Record<string, string> = {};

  if (name.value.trim() === '') errors.name = 'Ponle un nombre a la receta.';
  if (!Number.isFinite(Number(baseServings.value)) || Number(baseServings.value) < 1) {
    errors.base_servings = 'Indica al menos una porción.';
  }
  if (mealTypes.value.length === 0) errors.meal_types = 'Elige al menos una comida.';
  if (ingredients.length === 0) errors.ingredients = 'Agrega al menos un ingrediente.';
  if (imageUrl.value.trim() !== '') {
    try {
      new URL(imageUrl.value.trim());
    } catch {
      errors.image_url = 'Ingresa una URL pública válida.';
    }
  }

  ingredients.forEach((ingredient, index) => {
    if (!ingredient.product_id) errors[`ingredients.${index}.product_id`] = 'Elige un producto.';
    if (ingredient.quantity === '' || !Number.isFinite(Number(ingredient.quantity)) || Number(ingredient.quantity) <= 0) {
      errors[`ingredients.${index}.quantity`] = 'Ingresa una cantidad mayor a 0.';
    }
    if (!unitsFor(ingredient.product_id).includes(ingredient.unit)) {
      errors[`ingredients.${index}.unit`] = 'La unidad no es compatible con el producto.';
    }
  });

  localErrors.value = errors;
  return Object.keys(errors).length === 0;
};

const onSave = () => {
  if (props.saving || !validate()) return;

  emit('save', {
    name: name.value.trim(),
    base_servings: Number(baseServings.value),
    meal_types: [...mealTypes.value],
    course: courseValue.value,
    cuisine: cuisineValue.value,
    required_equipment: [...requiredEquipment.value],
    diet_tags: [...dietTags.value],
    prep_minutes: prepMinutes.value === '' ? null : Number(prepMinutes.value),
    instructions: instructions.value.trim() === '' ? null : instructions.value.trim(),
    image_url: imageUrl.value.trim() === '' ? null : imageUrl.value.trim(),
    ingredients: ingredients.map((ingredient) => ({
      product_id: ingredient.product_id,
      quantity: Number(ingredient.quantity),
      unit: ingredient.unit,
      is_optional: ingredient.is_optional
    })),
    origin: usedAi.value ? 'ai' : 'user'
  });
};
</script>
