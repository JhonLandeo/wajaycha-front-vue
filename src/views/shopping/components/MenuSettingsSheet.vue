<template>
  <BaseBottomSheet title="Configurar menú" description="Personas, comidas y días que quieres planificar." @close="emit('close')">
    <div class="space-y-5 pb-2">
      <div class="flex items-center justify-between gap-3">
        <div>
          <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Personas</p>
          <p class="text-xs text-gray-500 dark:text-neutral-400">Para cuántas personas cocinas.</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="btn-outline h-10 w-10 justify-center p-0" aria-label="Quitar una persona"
            @click="householdSize = Math.max(1, householdSize - 1)">−</button>
          <span class="w-6 text-center text-sm font-black tabular-nums">{{ householdSize }}</span>
          <button type="button" class="btn-outline h-10 w-10 justify-center p-0" aria-label="Agregar una persona"
            @click="householdSize = Math.min(20, householdSize + 1)">+</button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Comidas</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button v-for="meal in MEALS" :key="meal.value" type="button"
            class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
            :class="mealTypes.includes(meal.value) ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
            :aria-pressed="mealTypes.includes(meal.value)" @click="toggleMeal(meal.value)">
            {{ meal.label }}
          </button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Días que planificas</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button v-for="day in DAYS" :key="day.value" type="button"
            class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
            :class="planWeekdays.includes(day.value) ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
            :aria-pressed="planWeekdays.includes(day.value)" @click="toggleDay(day.value)">
            {{ day.label }}
          </button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Cómo sugerir</p>
        <p class="text-xs text-gray-500 dark:text-neutral-400">
          Qué debe priorizar la sugerencia al elegir recetas.
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button v-for="option in STRATEGIES" :key="option.value" type="button"
            class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
            :class="strategy === option.value ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
            :aria-pressed="strategy === option.value" @click="strategy = option.value">
            {{ option.label }}
          </button>
        </div>
        <p class="mt-1 text-xs text-gray-500 dark:text-neutral-400">
          {{ strategy === 'use_pantry' ? 'Usa primero lo que ya tienes en la despensa.' : strategy === 'save_money' ? 'Minimiza lo que falta comprar.' : 'Prioriza variedad y perfil; la despensa solo desempata.' }}
        </p>
      </div>

      <div>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Perfil de alimentación</p>
        <p class="text-xs text-gray-500 dark:text-neutral-400">
          Vegetariano y vegano filtran; alto en proteína y ligero priorizan recetas etiquetadas.
          La sugerencia también prefiere recetas que usen tus hábitos.
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button v-for="option in PROFILES" :key="option.value" type="button"
            class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
            :class="profile === option.value ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
            :aria-pressed="profile === option.value" @click="profile = option.value">
            {{ option.label }}
          </button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Objetivo diario</p>
        <p class="text-xs text-gray-500 dark:text-neutral-400">
          Valores aproximados por persona. Déjalo vacío para no evaluar calorías ni carbohidratos.
          No es consejo médico.
        </p>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <label class="block text-xs font-bold text-gray-600 dark:text-neutral-300">
            Calorías (kcal)
            <input v-model.number="dailyCalories" type="number" inputmode="numeric" min="800" max="5000"
              placeholder="Sin objetivo" class="form-input mt-1 min-h-[44px] w-full rounded-xl text-sm" />
          </label>
          <label class="block text-xs font-bold text-gray-600 dark:text-neutral-300">
            Carbohidratos en la cena (g)
            <input v-model.number="dinnerCarbs" type="number" inputmode="numeric" min="0" max="300"
              placeholder="Sin límite" class="form-input mt-1 min-h-[44px] w-full rounded-xl text-sm" />
          </label>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Cena</p>
        <p class="text-xs text-gray-500 dark:text-neutral-400">
          La cena tiene su propio tiempo y puede tener un tope de calorías. El tiempo general sigue aplicando.
        </p>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <label class="block text-xs font-bold text-gray-600 dark:text-neutral-300">
            Tiempo objetivo en la cena
            <select v-model.number="dinnerMaxPrepMinutes" class="form-input mt-1 min-h-[44px] w-full rounded-xl text-sm">
              <option :value="0">Sin límite</option>
              <option :value="15">15 minutos</option>
              <option :value="20">20 minutos</option>
              <option :value="25">25 minutos</option>
              <option :value="30">30 minutos</option>
              <option :value="45">45 minutos</option>
            </select>
          </label>
          <label class="block text-xs font-bold text-gray-600 dark:text-neutral-300">
            Calorías máximas (opcional)
            <input v-model.number="dinnerCalories" type="number" inputmode="numeric" min="200" max="2000"
              placeholder="Sin tope extra" class="form-input mt-1 min-h-[44px] w-full rounded-xl text-sm" />
          </label>
        </div>
        <p class="mt-1 text-[11px] text-gray-500 dark:text-neutral-400">
          Se permiten hasta 5 minutos más si no hay otra cena que cumpla el objetivo.
        </p>
      </div>

      <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
        Recetas nuevas por semana
        <select v-model.number="newRecipesPerWeek" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm">
          <option :value="0">0 · solo mi recetario</option>
          <option v-for="count in [1, 2, 3, 4, 5]" :key="count" :value="count">{{ count }}</option>
        </select>
        <span class="mt-1 block text-xs font-normal text-gray-500 dark:text-neutral-400">
          Cuántas recetas puede proponer la IA además de las que ya tienes. Incluirlas suma una llamada de IA y hace la sugerencia más lenta; en 0 solo se usa tu recetario.
        </span>
      </label>

      <label class="flex items-start gap-2 rounded-xl border border-gray-200 p-3 text-xs text-gray-600 dark:border-neutral-700 dark:text-neutral-300">
        <input v-model="considerPantry" type="checkbox" class="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
        <span>
          <span class="block text-sm font-bold text-gray-900 dark:text-neutral-100">Considerar mi despensa al proponer recetas nuevas</span>
          Desactivado por defecto: la IA respeta la receta tradicional. Actívalo si quieres que aproveche lo que ya tienes.
        </span>
      </label>

      <div>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Equipamiento</p>
        <p class="text-xs text-gray-500 dark:text-neutral-400">
          Solo se propondrán recetas que puedas preparar con lo que tienes.
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button type="button"
            class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
            :class="availableEquipment === null ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
            :aria-pressed="availableEquipment === null" @click="availableEquipment = null">
            Sin restricción
          </button>
          <button v-for="equipment in EQUIPMENT_OPTIONS" :key="equipment.value" type="button"
            class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
            :class="availableEquipment?.includes(equipment.value) ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
            :aria-pressed="availableEquipment?.includes(equipment.value) ?? false" @click="toggleEquipment(equipment.value)">
            {{ equipment.label }}
          </button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">No incluir</p>
        <p class="text-xs text-gray-500 dark:text-neutral-400">
          Productos o comidas que la sugerencia no debe proponer: alergias, dietas o disgustos.
        </p>
        <div v-if="excludedTerms.length" class="mt-2 flex flex-wrap gap-1.5">
          <span v-for="term in excludedTerms" :key="term"
            class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-600 dark:bg-neutral-700 dark:text-neutral-300">
            {{ term }}
            <button type="button" class="rounded-full px-1 text-gray-400 hover:text-red-500"
              :aria-label="`Quitar ${term}`" @click="removeExclusion(term)">×</button>
          </span>
        </div>
        <div class="mt-2 flex gap-2">
          <input v-model="newExclusion" type="text" placeholder="Ej. pescado, maní, cerdo"
            class="form-input min-h-[44px] min-w-0 flex-1 rounded-xl text-sm"
            @keyup.enter.prevent="addExclusion" />
          <button type="button" class="btn-outline min-h-[44px] shrink-0 px-3 text-xs" @click="addExclusion">
            Agregar
          </button>
        </div>
      </div>

      <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
        Tiempo máximo general (opcional)
        <select v-model.number="maxPrepMinutes" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm">
          <option :value="0">Sin límite</option>
          <option :value="20">20 minutos</option>
          <option :value="30">30 minutos</option>
          <option :value="45">45 minutos</option>
          <option :value="60">60 minutos</option>
        </select>
      </label>

      <p v-if="error" class="text-xs font-semibold text-red-500">{{ error }}</p>
    </div>

    <template #actions>
      <button type="button" class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:opacity-50"
        :disabled="saving" @click="confirm">
        {{ saving ? 'Guardando…' : 'Guardar configuración' }}
      </button>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import type {
  DietProfile,
  IMealPlanSettings,
  IMealPlanSettingsPayload,
  KitchenEquipment,
  MealType,
  MenuStrategy
} from '@/interfaces/IShopping';

const MEALS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];

const STRATEGIES: { value: MenuStrategy; label: string }[] = [
  { value: 'balanced', label: 'Equilibrado' },
  { value: 'use_pantry', label: 'Vaciar despensa' },
  { value: 'save_money', label: 'Ahorrar' }
];

const PROFILES: { value: DietProfile; label: string }[] = [
  { value: 'balanced', label: 'Equilibrado' },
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

const DAYS = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' },
  { value: 7, label: 'Dom' }
];

const props = defineProps<{
  settings: IMealPlanSettings;
  saving: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'save', payload: IMealPlanSettingsPayload): void;
}>();

const householdSize = ref(props.settings.household_size);
const mealTypes = ref<MealType[]>([...props.settings.meal_types]);
const planWeekdays = ref<number[]>([...props.settings.plan_weekdays]);
const excludedTerms = ref<string[]>([...(props.settings.excluded_terms ?? [])]);
const newExclusion = ref('');
const maxPrepMinutes = ref<number>(props.settings.max_prep_minutes ?? 0);
const strategy = ref<MenuStrategy>(props.settings.menu_strategy ?? 'balanced');
const availableEquipment = ref<KitchenEquipment[] | null>(props.settings.available_equipment ?? null);
const profile = ref<DietProfile>(props.settings.diet_profile ?? 'balanced');
const newRecipesPerWeek = ref<number>(props.settings.new_recipes_per_week ?? 5);
const dailyCalories = ref<number | string>(props.settings.daily_calorie_target ?? '');
const dinnerCarbs = ref<number | string>(props.settings.dinner_carb_limit_g ?? '');
const dinnerMaxPrepMinutes = ref<number>(
  props.settings.dinner_max_prep_minutes === null || props.settings.dinner_max_prep_minutes === undefined
    ? 0
    : props.settings.dinner_max_prep_minutes
);
const dinnerCalories = ref<number | string>(props.settings.dinner_calorie_limit ?? '');
const considerPantry = ref<boolean>(props.settings.consider_pantry_in_ai_recipes ?? false);
const error = ref('');

const toggleEquipment = (equipment: KitchenEquipment) => {
  const current = availableEquipment.value ?? [];
  availableEquipment.value = current.includes(equipment)
    ? current.filter((candidate) => candidate !== equipment)
    : [...current, equipment];
};

const toggleMeal = (meal: MealType) => {
  mealTypes.value = mealTypes.value.includes(meal)
    ? mealTypes.value.filter((candidate) => candidate !== meal)
    : [...mealTypes.value, meal];
};

const toggleDay = (day: number) => {
  planWeekdays.value = planWeekdays.value.includes(day)
    ? planWeekdays.value.filter((candidate) => candidate !== day)
    : [...planWeekdays.value, day];
};

const addExclusion = () => {
  const term = newExclusion.value.trim();
  if (!term) return;

  const alreadyThere = excludedTerms.value.some((current) => current.toLowerCase() === term.toLowerCase());
  if (!alreadyThere) {
    excludedTerms.value = [...excludedTerms.value, term];
  }
  newExclusion.value = '';
};

const removeExclusion = (term: string) => {
  excludedTerms.value = excludedTerms.value.filter((current) => current !== term);
};

const positiveNumberOrNull = (value: number | string): number | null => {
  const numeric = typeof value === 'number' ? value : Number(value);

  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
};

const confirm = () => {
  if (mealTypes.value.length === 0) {
    error.value = 'Elige al menos una comida.';
    return;
  }
  if (planWeekdays.value.length === 0) {
    error.value = 'Elige al menos un día.';
    return;
  }

  error.value = '';
  emit('save', {
    household_size: householdSize.value,
    meal_types: [...mealTypes.value],
    plan_weekdays: [...planWeekdays.value].sort((a, b) => a - b),
    excluded_terms: [...excludedTerms.value],
    max_prep_minutes: maxPrepMinutes.value === 0 ? null : maxPrepMinutes.value,
    menu_strategy: strategy.value,
    available_equipment: availableEquipment.value,
    diet_profile: profile.value,
    new_recipes_per_week: newRecipesPerWeek.value,
    daily_calorie_target: positiveNumberOrNull(dailyCalories.value),
    dinner_carb_limit_g: positiveNumberOrNull(dinnerCarbs.value),
    dinner_max_prep_minutes: dinnerMaxPrepMinutes.value === 0 ? null : dinnerMaxPrepMinutes.value,
    dinner_calorie_limit: positiveNumberOrNull(dinnerCalories.value),
    consider_pantry_in_ai_recipes: considerPantry.value
  });
};
</script>
