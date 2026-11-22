<template>
  <BaseBottomSheet size="xl" title="Previsualizar semana" description="Nada se guarda hasta que apliques la propuesta."
    @close="emit('cancel')">
    <div class="space-y-4 pb-2">
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center rounded-full px-2.5 py-1 text-2xs font-black uppercase tracking-wider"
          :class="source === 'ai' ? 'bg-action/10 text-action-strong ' : 'bg-warning/10 text-warning bg-warning/10 text-warning'">
          {{ source === 'ai' ? 'Propuesta IA' : 'Recetario' }}
        </span>
        <span class="text-xs text-ink-muted">
          Valores nutricionales aproximados por persona.
        </span>
      </div>

      <p v-if="source === 'fallback'" class="rounded-xl bg-warning/10 p-3 text-xs font-semibold text-warning bg-warning/10 text-warning">
        La IA no respondió; esta propuesta se armó con tu recetario y tus reglas.
      </p>

      <div class="rounded-xl border border-line bg-surface-raised p-3">
        <p class="text-sm font-bold text-ink">
          {{ diff.changed }} {{ diff.changed === 1 ? 'comida cambia' : 'comidas cambian' }} ·
          {{ diff.kept }} se {{ diff.kept === 1 ? 'mantiene' : 'mantienen' }}
          <template v-if="diff.removed > 0">
            · {{ diff.removed }} se {{ diff.removed === 1 ? 'quita' : 'quitan' }}
          </template>
        </p>
        <p class="mt-1 text-xs text-ink-muted">Comparado con el menú guardado de esta semana.</p>
      </div>

      <div class="grid gap-2 sm:grid-cols-3">
        <div class="rounded-xl border border-line bg-surface-raised p-3 border-line bg-surface-raised">
          <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Comidas</p>
          <p class="mt-1 text-xl font-black tabular-nums text-ink">{{ plannedMeals }}</p>
          <p class="text-2xs text-ink-muted">{{ daysWithFood }} de {{ days.length }} días con propuesta</p>
        </div>
        <div class="rounded-xl border border-line bg-surface-raised p-3 border-line bg-surface-raised">
          <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Promedio diario</p>
          <p class="mt-1 text-xl font-black tabular-nums text-ink">
            {{ averageKcal === null ? '—' : `${averageKcal} kcal` }}
          </p>
          <p class="text-2xs text-ink-muted">
            {{ settings.daily_calorie_target ? `Objetivo ${settings.daily_calorie_target} kcal` : 'Sin objetivo calórico' }}
          </p>
        </div>
        <div class="rounded-xl border border-line bg-surface-raised p-3 border-line bg-surface-raised">
          <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Cena</p>
          <p class="mt-1 text-xl font-black tabular-nums text-ink">
            {{ averageDinnerCarbs === null ? '—' : `${averageDinnerCarbs} g` }}
          </p>
          <p class="text-2xs text-ink-muted">
            {{ settings.dinner_carb_limit_g ? `Límite ${settings.dinner_carb_limit_g} g de carbohidratos` : 'Sin límite en la cena' }}
          </p>
        </div>
      </div>

      <div v-if="days.length === 0" class="rounded-xl bg-surface-raised p-3 text-xs text-ink-muted bg-surface-raised text-ink-muted">
        La propuesta quedó vacía. Puedes cancelar y volver a sugerir.
      </div>

      <div v-else class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <article v-for="day in days" :key="day.date" class="card overflow-hidden">
          <header draggable="true" class="cursor-grab border-b border-line-soft px-3 py-2.5 active:cursor-grabbing border-line"
            @dragstart="startDayDrag(day.date, $event)" @dragover.prevent="dragOver = `day:${day.date}`"
            @dragleave="dragOver = null" @drop.prevent="dropDay(day.date)" @dragend="clearDrag"
            :class="dragOver === `day:${day.date}` ? 'bg-action/5' : ''">
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ day.label }}</p>
                <p class="text-sm font-black text-ink">{{ day.shortDate }}</p>
              </div>
              <div class="text-right">
                <p class="text-sm font-black tabular-nums text-ink">
                  {{ dayCalories(day.date) === null ? '—' : `${dayCalories(day.date)} kcal` }}
                </p>
                <p class="text-2xs font-semibold tabular-nums"
                  :class="isOverCalories(day.date) ? 'text-danger' : 'text-ink-faint'">
                  {{ dayCarbs(day.date) === null ? '' : `${dayCarbs(day.date)} g carb` }}
                </p>
              </div>
            </div>
            <div class="mt-2 flex flex-wrap gap-1">
              <span v-if="isOverCalories(day.date)"
                class="rounded-full bg-danger/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-danger bg-danger/10 text-danger">
                Sobre el objetivo
              </span>
              <span v-if="isOverDinnerCarbs(day.date)"
                class="rounded-full bg-warning/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-warning bg-warning/10 text-warning">
                Cena con carbohidratos
              </span>
              <span v-if="dayIsIncomplete(day.date)"
                class="rounded-full bg-surface-hover px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-ink-muted bg-surface-hover text-ink-soft">
                Estimado parcial
              </span>
            </div>
          </header>

          <div class="divide-y divide-line-soft">
            <MenuPreviewMeal
              v-for="meal in activeMeals" :key="`${day.date}|${meal.value}`"
              :meal-value="meal.value" :meal-label="meal.label"
              :entry-id="entryFor(day.date, meal.value)?.id ?? null"
              :title="entryFor(day.date, meal.value) ? entryTitle(entryFor(day.date, meal.value)!) : null"
              :drink-title="entryFor(day.date, meal.value) ? entryDrinkTitle(entryFor(day.date, meal.value)!) : null"
              :meta="entryFor(day.date, meal.value) ? entryMeta(entryFor(day.date, meal.value)!) : ''"
              :nutrition="entryFor(day.date, meal.value) ? entryNutritionLabel(entryFor(day.date, meal.value)!) : null"
              :kind="entryFor(day.date, meal.value)?.kind ?? null"
              :kind-label="entryFor(day.date, meal.value)?.kind_label ?? null"
              :is-ai="entryFor(day.date, meal.value)?.recipe?.origin === 'ai'"
              :rescheduled="Boolean(entryFor(day.date, meal.value)?.rescheduled_from)"
              :image-url="entryFor(day.date, meal.value)?.recipe?.image_url ?? null"
              :has-entry="Boolean(entryFor(day.date, meal.value))"
              :applying="applying"
              :alternative-loading="isAlternativeLoading(day.date, meal.value)"
              :drag-active="dragOver === `meal:${day.date}|${meal.value}`"
              @move="emit('move-request', day.date, meal.value)"
              @choose="emit('choose', day.date, meal.value)"
              @alternative="emit('alternative', day.date, meal.value)"
              @remove="emit('remove-entry', $event)"
              @drag-start="startMealDrag(day.date, meal.value, $event)"
              @drag-over="dragOver = `meal:${day.date}|${meal.value}`"
              @drag-leave="dragOver = null"
              @drop="dropMeal(day.date, meal.value)"
              @drag-end="clearDrag" />
          </div>

          <footer class="flex items-center justify-between gap-2 border-t border-line-soft px-3 py-2 border-line">
            <p class="text-2xs text-ink-faint">
              {{ plannedMealsFor(day.date) }} {{ plannedMealsFor(day.date) === 1 ? 'comida' : 'comidas' }}
            </p>
            <div class="flex items-center gap-1">
              <IconButton label="Mover día" icon="hi-switch-horizontal" size="sm" variant="outline"
                :disabled="applying" @click="emit('move-day-request', day.date)" />
              <IconButton label="Vaciar día" icon="hi-trash" size="sm" variant="danger"
                :disabled="applying || plannedMealsFor(day.date) === 0" @click="emit('clear-day', day.date)" />
            </div>
          </footer>
        </article>
      </div>

      <PreviewChat
        :messages="chatMessages"
        :sending="chatSending"
        :error="chatError"
        @send="emit('send-chat', $event)" />
      <p v-if="error" role="alert" class="text-xs font-semibold text-danger">{{ error }}</p>
    </div>

    <template #actions>
      <Button type="button" class="min-h-11 w-full rounded-xl text-sm font-bold disabled:opacity-50" :disabled="applying" @click="emit('apply')">
        {{ applying ? 'Aplicando…' : `Aplicar semana (${plannedMeals})` }}
      </Button>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" class="min-h-11 rounded-xl border border-danger/30 px-3 text-sm font-bold text-danger hover:bg-danger/10 disabled:opacity-50 border-danger/30 text-danger hover:bg-danger/10"
          :disabled="applying" @click="emit('clear-week')">
          Vaciar propuesta
        </button>
        <Button variant="outline" type="button" class="min-h-11 rounded-xl text-sm font-bold disabled:opacity-50" :disabled="applying" @click="emit('cancel')">
          Cancelar
        </Button>
      </div>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import IconButton from '@/components/IconButton.vue';
import MenuPreviewMeal from '@/views/shopping/components/MenuPreviewMeal.vue';
import PreviewChat from '@/views/shopping/components/PreviewChat.vue';
import type { IMealPlan, IMealPlanEntry, MealType } from '@/interfaces/IShopping';
import type { IPreviewChatMessage } from '@/composables/usePreviewChat';
import { formatDayMonth, todayInLima } from '@/utils/shoppingFormat';
import Button from "@/components/Button.vue";

const props = defineProps<{
  preview: IMealPlan;
  /** The saved menu of the same week, for the change summary. */
  current?: IMealPlan | null;
  source: 'ai' | 'fallback';
  applying: boolean;
  error: string | null;
  alternativeLoading: string | null;
  chatMessages: IPreviewChatMessage[];
  chatSending: boolean;
  chatError: string | null;
}>();

const emit = defineEmits<{
  (e: 'cancel'): void;
  (e: 'apply'): void;
  (e: 'remove-entry', id: number): void;
  (e: 'clear-day', date: string): void;
  (e: 'clear-week'): void;
  (e: 'alternative', date: string, meal: MealType): void;
  (e: 'choose', date: string, meal: MealType): void;
  (e: 'move-request', date: string, meal: MealType): void;
  (e: 'move-meal', sourceDate: string, targetDate: string, meal: MealType): void;
  (e: 'move-day-request', date: string): void;
  (e: 'swap-day', dateA: string, dateB: string): void;
  (e: 'send-chat', text: string): void;
}>();

const MEALS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];
const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const settings = computed(() => props.preview.settings);
const activeMeals = computed(() => MEALS.filter((meal) => settings.value.meal_types.includes(meal.value)));

const draggingMeal = ref<{ date: string; meal: MealType } | null>(null);
const draggingDay = ref<string | null>(null);
const dragOver = ref<string | null>(null);

const startMealDrag = (date: string, meal: MealType, event: DragEvent) => {
  event.stopPropagation();
  draggingMeal.value = { date, meal };
  draggingDay.value = null;
  event.dataTransfer?.setData('text/plain', `${date}|${meal}`);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
};

const dropMeal = (targetDate: string, meal: MealType) => {
  const source = draggingMeal.value;
  if (source !== null && source.meal === meal && source.date !== targetDate) {
    emit('move-meal', source.date, targetDate, meal);
  }
  clearDrag();
};

const startDayDrag = (date: string, event: DragEvent) => {
  event.stopPropagation();
  draggingDay.value = date;
  draggingMeal.value = null;
  event.dataTransfer?.setData('text/plain', date);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
};

const dropDay = (targetDate: string) => {
  if (draggingDay.value !== null && draggingDay.value !== targetDate) {
    emit('swap-day', draggingDay.value, targetDate);
  }
  clearDrag();
};

const clearDrag = () => {
  draggingMeal.value = null;
  draggingDay.value = null;
  dragOver.value = null;
};

const isCurrentWeek = computed(() => {
  const today = todayInLima();

  return props.preview.week.starts_on <= today && today <= props.preview.week.ends_on;
});

const days = computed(() => {
  const today = todayInLima();
  const all = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(props.preview.week.starts_on, index);
    const parsed = parseIso(date);
    const weekday = ((parsed.getDay() + 6) % 7) + 1;

    return {
      date,
      weekday,
      label: WEEKDAYS[index],
      shortDate: formatDayMonth(date)
    };
  }).filter((day) => settings.value.plan_weekdays.includes(day.weekday));

  return isCurrentWeek.value ? all.filter((day) => day.date >= today) : all;
});

const entryFor = (date: string, meal: MealType): IMealPlanEntry | null =>
  props.preview.entries.find((entry) => entry.plan_date === date && entry.meal_type === meal) ?? null;

const plannedMealsFor = (date: string): number =>
  props.preview.entries.filter((entry) => entry.plan_date === date).length;

const plannedMeals = computed(() => props.preview.entries.length);
const daysWithFood = computed(() => new Set(props.preview.entries.map((entry) => entry.plan_date)).size);

const diff = computed(() => {
  const current = props.current?.entries ?? [];
  const key = (entry: IMealPlanEntry): string => `${entry.plan_date}|${entry.meal_type}`;
  const currentByKey = new Map(current.map((entry) => [key(entry), entry]));
  const previewKeys = new Set(props.preview.entries.map(key));
  let changed = 0;
  let kept = 0;

  for (const entry of props.preview.entries) {
    const previous = currentByKey.get(key(entry));
    if (previous && previous.kind === entry.kind && previous.recipe_id === entry.recipe_id) {
      kept++;
    } else {
      changed++;
    }
  }

  const removed = current.filter((entry) => !previewKeys.has(key(entry))).length;

  return { changed, kept, removed };
});

const entryTitle = (entry: IMealPlanEntry): string => {
  if (entry.kind === 'eat_out') return 'Comer fuera';
  if (entry.kind === 'free') return 'Comida libre';
  return entry.recipe?.name ?? entry.leftover_from?.recipe_name ?? 'Receta';
};

const entryDrinkTitle = (entry: IMealPlanEntry): string | null => entry.drink_recipe?.name ?? null;

const entryMeta = (entry: IMealPlanEntry): string => {
  if (entry.kind === 'eat_out' || entry.kind === 'free') return entry.kind_label;
  if (entry.kind === 'leftover') {
    return `${entry.servings} porc. · de ${entry.leftover_from ? formatDayMonth(entry.leftover_from.plan_date) : 'otra comida'}`;
  }

  return entry.cook_servings > entry.servings
    ? `${entry.servings} porc. · cocina ${entry.cook_servings}`
    : `${entry.servings} porc.`;
};

const perPerson = (entry: IMealPlanEntry) => {
  if (!entry.nutrition || entry.servings < 1) {
    return null;
  }

  return {
    kcal: entry.nutrition.calories_kcal / entry.servings,
    carbs: entry.nutrition.carbs_g / entry.servings,
    complete: entry.nutrition.is_complete
  };
};

const entryNutritionLabel = (entry: IMealPlanEntry): string => {
  const nutrition = perPerson(entry);

  if (!nutrition) {
    return '';
  }

  return `${Math.round(nutrition.kcal)} kcal · ${Math.round(nutrition.carbs)} g carb${nutrition.complete ? '' : ' (parcial)'}`;
};

const dayTotals = (date: string) => {
  const entries = props.preview.entries.filter((entry) => entry.plan_date === date);
  let kcal = 0;
  let carbs = 0;
  let incomplete = false;
  let hasNutrition = false;

  for (const entry of entries) {
    const nutrition = perPerson(entry);

    if (!nutrition) {
      continue;
    }

    hasNutrition = true;
    kcal += nutrition.kcal;
    carbs += nutrition.carbs;
    incomplete = incomplete || !nutrition.complete;
  }

  return { kcal: hasNutrition ? Math.round(kcal) : null, carbs: hasNutrition ? Math.round(carbs) : null, incomplete };
};

const dayCalories = (date: string): number | null => dayTotals(date).kcal;
const dayCarbs = (date: string): number | null => dayTotals(date).carbs;
const dayIsIncomplete = (date: string): boolean => dayTotals(date).incomplete;

const dinnerCarbs = (date: string): number | null => {
  const entry = entryFor(date, 'dinner');
  const nutrition = entry ? perPerson(entry) : null;

  return nutrition ? Math.round(nutrition.carbs) : null;
};

const isOverCalories = (date: string): boolean => {
  const total = dayCalories(date);
  const target = settings.value.daily_calorie_target;

  return total !== null && typeof target === 'number' && target > 0 && total > target;
};

const isOverDinnerCarbs = (date: string): boolean => {
  const carbs = dinnerCarbs(date);
  const limit = settings.value.dinner_carb_limit_g;

  return carbs !== null && typeof limit === 'number' && carbs > limit;
};

const averageKcal = computed(() => {
  const values = days.value
    .map((day) => dayCalories(day.date))
    .filter((value): value is number => value !== null);

  return values.length === 0 ? null : Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
});

const averageDinnerCarbs = computed(() => {
  const values = days.value
    .map((day) => dinnerCarbs(day.date))
    .filter((value): value is number => value !== null);

  return values.length === 0 ? null : Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
});

const isAlternativeLoading = (date: string, meal: MealType): boolean =>
  props.alternativeLoading === `${date}|${meal}`;

function parseIso(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(value: string, daysToAdd: number): string {
  const date = parseIso(value);
  date.setDate(date.getDate() + daysToAdd);
  return isoDate(date);
}
</script>
