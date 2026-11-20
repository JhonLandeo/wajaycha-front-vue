<template>
  <BaseBottomSheet title="Configurar menú" description="Personas, comidas y días que quieres planificar." @close="emit('close')">
    <div class="space-y-5 pb-2">
      <div class="flex items-center justify-between gap-3">
        <div>
          <p class="text-sm font-bold text-ink">Personas</p>
          <p class="text-xs text-ink-muted">Para cuántas personas cocinas.</p>
        </div>
        <div class="flex items-center gap-2">
          <IconButton icon="hi-minus-circle" label="Quitar una persona" variant="outline"
            @click="householdSize = Math.max(1, householdSize - 1)" />
          <span class="w-6 text-center text-sm font-black tabular-nums">{{ householdSize }}</span>
          <IconButton icon="hi-plus" label="Agregar una persona" variant="outline"
            @click="householdSize = Math.min(20, householdSize + 1)" />
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-ink">Comidas</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <Button v-for="meal in MEALS" :key="meal.value" type="button" size="sm"
            :variant="mealTypes.includes(meal.value) ? 'soft' : 'outline'"
            :pressed="mealTypes.includes(meal.value)" @click="toggleMeal(meal.value)">
            {{ meal.label }}
          </Button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-ink">Días que planificas</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <Button v-for="day in DAYS" :key="day.value" type="button" size="sm"
            :variant="planWeekdays.includes(day.value) ? 'soft' : 'outline'"
            :pressed="planWeekdays.includes(day.value)" @click="toggleDay(day.value)">
            {{ day.label }}
          </Button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-ink">Cómo sugerir</p>
        <p class="text-xs text-ink-muted">
          Qué debe priorizar la sugerencia al elegir recetas.
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <Button v-for="option in STRATEGIES" :key="option.value" type="button" size="sm"
            :variant="strategy === option.value ? 'soft' : 'outline'"
            :pressed="strategy === option.value" @click="strategy = option.value">
            {{ option.label }}
          </Button>
        </div>
        <p class="mt-1 text-xs text-ink-muted">
          {{ strategy === 'use_pantry' ? 'Usa primero lo que ya tienes en la despensa.' : strategy === 'save_money' ? 'Minimiza lo que falta comprar.' : 'Prioriza variedad y perfil; la despensa solo desempata.' }}
        </p>
      </div>

      <div>
        <p class="text-sm font-bold text-ink">Perfil de alimentación</p>
        <p class="text-xs text-ink-muted">
          Vegetariano y vegano filtran; alto en proteína y ligero priorizan recetas etiquetadas.
          La sugerencia también prefiere recetas que usen tus hábitos.
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <Button v-for="option in PROFILES" :key="option.value" type="button" size="sm"
            :variant="profile === option.value ? 'soft' : 'outline'"
            :pressed="profile === option.value" @click="profile = option.value">
            {{ option.label }}
          </Button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-ink">Objetivo diario</p>
        <p class="text-xs text-ink-muted">
          Valores aproximados por persona. Déjalo vacío para no evaluar calorías ni carbohidratos.
          No es consejo médico.
        </p>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <Field label="Calorías (kcal)">
            <template #default="{ id, describedBy }">
              <input :id="id" :aria-describedby="describedBy" v-model.number="dailyCalories"
                type="number" inputmode="numeric" min="800" max="5000" placeholder="Sin objetivo"
                class="form-input mt-1 min-h-11 w-full rounded-xl text-sm" />
            </template>
          </Field>
          <Field label="Carbohidratos en la cena (g)">
            <template #default="{ id, describedBy }">
              <input :id="id" :aria-describedby="describedBy" v-model.number="dinnerCarbs"
                type="number" inputmode="numeric" min="0" max="300" placeholder="Sin límite"
                class="form-input mt-1 min-h-11 w-full rounded-xl text-sm" />
            </template>
          </Field>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-ink">Cena</p>
        <p class="text-xs text-ink-muted">
          La cena tiene su propio tiempo y puede tener un tope de calorías. El tiempo general sigue aplicando.
        </p>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <Field label="Tiempo objetivo en la cena" input-id="dinner-prep-minutes">
            <template #default="{ id, describedBy }">
              <select :id="id" :aria-describedby="describedBy" v-model.number="dinnerMaxPrepMinutes"
                class="form-input mt-1 min-h-11 w-full rounded-xl text-sm">
                <option :value="0">Sin límite</option>
                <option :value="15">15 minutos</option>
                <option :value="20">20 minutos</option>
                <option :value="25">25 minutos</option>
                <option :value="30">30 minutos</option>
                <option :value="45">45 minutos</option>
              </select>
            </template>
          </Field>
          <Field label="Calorías máximas (opcional)">
            <template #default="{ id, describedBy }">
              <input :id="id" :aria-describedby="describedBy" v-model.number="dinnerCalories"
                type="number" inputmode="numeric" min="200" max="2000" placeholder="Sin tope extra"
                class="form-input mt-1 min-h-11 w-full rounded-xl text-sm" />
            </template>
          </Field>
        </div>
        <p class="mt-1 text-2xs text-ink-muted">
          Se permiten hasta 5 minutos más si no hay otra cena que cumpla el objetivo.
        </p>
      </div>

      <Field label="Recetas nuevas por semana" input-id="new-recipes-per-week"
        hint="Cuántas recetas puede proponer la IA además de las que ya tienes. Incluirlas suma una llamada de IA y hace la sugerencia más lenta; en 0 solo se usa tu recetario.">
        <template #default="{ id }">
          <select :id="id" v-model.number="newRecipesPerWeek" class="form-input mt-2 min-h-11 w-full rounded-xl text-sm">
            <option :value="0">0 · solo mi recetario</option>
            <option v-for="count in [1, 2, 3, 4, 5]" :key="count" :value="count">{{ count }}</option>
          </select>
        </template>
      </Field>

      <label class="flex items-start gap-2 rounded-xl border border-line p-3 text-xs text-ink-soft">
        <input v-model="considerPantry" type="checkbox" class="mt-0.5 h-4 w-4 rounded border-line-strong text-action-strong focus:ring-action" />
        <span>
          <span class="block text-sm font-bold text-ink">Considerar mi despensa al proponer recetas nuevas</span>
          Desactivado por defecto: la IA respeta la receta tradicional. Actívalo si quieres que aproveche lo que ya tienes.
        </span>
      </label>

      <div>
        <p class="text-sm font-bold text-ink">Equipamiento</p>
        <p class="text-xs text-ink-muted">
          Solo se propondrán recetas que puedas preparar con lo que tienes.
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <Button type="button" size="sm"
            :variant="availableEquipment === null ? 'soft' : 'outline'"
            :pressed="availableEquipment === null" @click="availableEquipment = null">
            Sin restricción
          </Button>
          <Button v-for="equipment in EQUIPMENT_OPTIONS" :key="equipment.value" type="button" size="sm"
            :variant="availableEquipment?.includes(equipment.value) ? 'soft' : 'outline'"
            :pressed="availableEquipment?.includes(equipment.value) ?? false"
            @click="toggleEquipment(equipment.value)">
            {{ equipment.label }}
          </Button>
        </div>
      </div>

      <div>
        <p class="text-sm font-bold text-ink">No incluir</p>
        <p class="text-xs text-ink-muted">
          Productos o comidas que la sugerencia no debe proponer: alergias, dietas o disgustos.
        </p>
        <div v-if="excludedTerms.length" class="mt-2 flex flex-wrap gap-1.5">
          <span v-for="term in excludedTerms" :key="term"
            class="inline-flex items-center gap-1 rounded-full bg-surface-hover px-2 py-1 text-2xs font-semibold text-ink-soft">
            {{ term }}
            <button type="button" class="rounded-full px-1 text-ink-faint hover:text-danger"
              :aria-label="`Quitar ${term}`" @click="removeExclusion(term)">×</button>
          </span>
        </div>
        <div class="mt-2 flex gap-2">
          <input v-model="newExclusion" type="text" placeholder="Ej. pescado, maní, cerdo"
            aria-label="Nuevo término a excluir"
            class="form-input min-h-11 min-w-0 flex-1 rounded-xl text-sm"
            @keyup.enter.prevent="addExclusion" />
          <Button variant="outline" type="button" class="shrink-0 px-3 text-xs" @click="addExclusion">
            Agregar
          </Button>
        </div>
      </div>

      <Field label="Tiempo máximo general (opcional)" input-id="max-prep-minutes">
        <template #default="{ id }">
          <select :id="id" v-model.number="maxPrepMinutes" class="form-input mt-2 min-h-11 w-full rounded-xl text-sm">
            <option :value="0">Sin límite</option>
            <option :value="20">20 minutos</option>
            <option :value="30">30 minutos</option>
            <option :value="45">45 minutos</option>
            <option :value="60">60 minutos</option>
          </select>
        </template>
      </Field>

      <p v-if="error" class="text-xs font-semibold text-danger">{{ error }}</p>
    </div>

    <template #actions>
      <Button type="button" block :disabled="saving" @click="confirm">
        {{ saving ? 'Guardando…' : 'Guardar configuración' }}
      </Button>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import Button from "@/components/Button.vue";
import Field from "@/components/Field.vue";
import IconButton from "@/components/IconButton.vue";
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
