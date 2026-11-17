<template>
  <BaseBottomSheet size="xl" title="Previsualizar semana" description="Nada se guarda hasta que apliques la propuesta."
    @close="emit('cancel')">
    <div class="space-y-4 pb-2">
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
          :class="source === 'ai' ? 'bg-primary/10 text-primaryDeep dark:text-primary' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'">
          {{ source === 'ai' ? 'Propuesta IA' : 'Recetario' }}
        </span>
        <span class="text-xs text-gray-500 dark:text-neutral-400">
          Valores nutricionales aproximados por persona.
        </span>
      </div>

      <p v-if="source === 'fallback'" class="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
        La IA no respondió; esta propuesta se armó con tu recetario y tus reglas.
      </p>

      <div class="grid gap-2 sm:grid-cols-3">
        <div class="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-neutral-700 dark:bg-neutral-900/40">
          <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Comidas</p>
          <p class="mt-1 text-xl font-black tabular-nums text-gray-900 dark:text-neutral-100">{{ plannedMeals }}</p>
          <p class="text-[11px] text-gray-500 dark:text-neutral-400">{{ daysWithFood }} de {{ days.length }} días con propuesta</p>
        </div>
        <div class="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-neutral-700 dark:bg-neutral-900/40">
          <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Promedio diario</p>
          <p class="mt-1 text-xl font-black tabular-nums text-gray-900 dark:text-neutral-100">
            {{ averageKcal === null ? '—' : `${averageKcal} kcal` }}
          </p>
          <p class="text-[11px] text-gray-500 dark:text-neutral-400">
            {{ settings.daily_calorie_target ? `Objetivo ${settings.daily_calorie_target} kcal` : 'Sin objetivo calórico' }}
          </p>
        </div>
        <div class="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-neutral-700 dark:bg-neutral-900/40">
          <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Cena</p>
          <p class="mt-1 text-xl font-black tabular-nums text-gray-900 dark:text-neutral-100">
            {{ averageDinnerCarbs === null ? '—' : `${averageDinnerCarbs} g` }}
          </p>
          <p class="text-[11px] text-gray-500 dark:text-neutral-400">
            {{ settings.dinner_carb_limit_g ? `Límite ${settings.dinner_carb_limit_g} g de carbohidratos` : 'Sin límite en la cena' }}
          </p>
        </div>
      </div>

      <div v-if="days.length === 0" class="rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-neutral-900/40 dark:text-neutral-400">
        La propuesta quedó vacía. Puedes cancelar y volver a sugerir.
      </div>

      <div v-else class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <article v-for="day in days" :key="day.date" class="card overflow-hidden">
          <header draggable="true" class="cursor-grab border-b border-gray-100 px-3 py-2.5 active:cursor-grabbing dark:border-neutral-700"
            @dragstart="startDayDrag(day.date, $event)" @dragover.prevent="dragOver = `day:${day.date}`"
            @dragleave="dragOver = null" @drop.prevent="dropDay(day.date)" @dragend="clearDrag"
            :class="dragOver === `day:${day.date}` ? 'bg-primary/5' : ''">
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">{{ day.label }}</p>
                <p class="text-sm font-black text-gray-900 dark:text-neutral-100">{{ day.shortDate }}</p>
              </div>
              <div class="text-right">
                <p class="text-sm font-black tabular-nums text-gray-900 dark:text-neutral-100">
                  {{ dayCalories(day.date) === null ? '—' : `${dayCalories(day.date)} kcal` }}
                </p>
                <p class="text-[10px] font-semibold tabular-nums"
                  :class="isOverCalories(day.date) ? 'text-red-600 dark:text-red-400' : 'text-gray-400'">
                  {{ dayCarbs(day.date) === null ? '' : `${dayCarbs(day.date)} g carb` }}
                </p>
              </div>
            </div>
            <div class="mt-2 flex flex-wrap gap-1">
              <span v-if="isOverCalories(day.date)"
                class="rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-red-700 dark:bg-red-900/30 dark:text-red-300">
                Sobre el objetivo
              </span>
              <span v-if="isOverDinnerCarbs(day.date)"
                class="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                Cena con carbohidratos
              </span>
              <span v-if="dayIsIncomplete(day.date)"
                class="rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-gray-500 dark:bg-neutral-700 dark:text-neutral-300">
                Estimado parcial
              </span>
            </div>
          </header>

          <div class="divide-y divide-gray-100 dark:divide-neutral-700">
            <div v-for="meal in activeMeals" :key="`${day.date}|${meal.value}`"
              class="cursor-grab px-3 py-2.5 active:cursor-grabbing" draggable="true"
              @dragstart="startMealDrag(day.date, meal.value, $event)" @dragover.prevent="dragOver = `meal:${day.date}|${meal.value}`"
              @dragleave="dragOver = null" @drop.prevent="dropMeal(day.date, meal.value)" @dragend="clearDrag"
              :class="dragOver === `meal:${day.date}|${meal.value}` ? 'bg-primary/5' : ''">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-[9px] font-bold uppercase tracking-wider text-gray-400">{{ meal.label }}</p>
                  <template v-if="entryFor(day.date, meal.value)">
                    <div class="mt-0.5 flex items-center gap-1.5">
                      <p class="truncate text-sm font-semibold text-gray-900 dark:text-neutral-100">
                        {{ entryTitle(entryFor(day.date, meal.value)!) }}
                      </p>
                      <span v-if="entryFor(day.date, meal.value)!.kind === 'leftover'"
                        class="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                        {{ entryFor(day.date, meal.value)!.kind_label }}
                      </span>
                      <span v-if="entryFor(day.date, meal.value)!.recipe?.origin === 'ai'"
                        title="Recomendación de IA"
                        class="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                        <span aria-hidden="true">✦</span> IA
                      </span>
                    </div>
                    <p v-if="entryDrinkTitle(entryFor(day.date, meal.value)!)" class="mt-0.5 truncate text-[11px] font-semibold text-primaryDeep dark:text-primary">
                      + {{ entryDrinkTitle(entryFor(day.date, meal.value)!) }}
                    </p>
                    <p class="mt-0.5 text-[10px] text-gray-400">
                      {{ entryMeta(entryFor(day.date, meal.value)!) }}
                    </p>
                    <p v-if="entryNutritionLabel(entryFor(day.date, meal.value)!)" class="mt-1 text-[10px] font-semibold tabular-nums text-gray-500 dark:text-neutral-400">
                      {{ entryNutritionLabel(entryFor(day.date, meal.value)!) }}
                    </p>
                  </template>
                  <p v-else class="mt-1 text-xs text-gray-400">Sin propuesta</p>
                </div>
                <div class="flex shrink-0 flex-col items-end gap-1">
                  <button type="button"
                    class="rounded-lg border border-gray-200 px-2 py-1 text-[10px] font-bold text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-700/30"
                    :disabled="applying"
                    @click="emit('move-request', day.date, meal.value)">
                    Mover
                  </button>
                  <button type="button"
                    class="rounded-lg border border-gray-200 px-2 py-1 text-[10px] font-bold text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-700/30"
                    :disabled="applying"
                    @click="emit('choose', day.date, meal.value)">
                    {{ entryFor(day.date, meal.value) ? 'Cambiar' : 'Elegir' }}
                  </button>
                  <button type="button"
                    class="rounded-lg border border-primary/30 px-2 py-1 text-[10px] font-bold text-primaryDeep transition-colors hover:bg-primary/5 disabled:opacity-50 dark:text-primary"
                    :disabled="applying || isAlternativeLoading(day.date, meal.value)"
                    @click="emit('alternative', day.date, meal.value)">
                    {{ isAlternativeLoading(day.date, meal.value) ? 'Buscando…' : 'Otra opción' }}
                  </button>
                  <button v-if="entryFor(day.date, meal.value)" type="button"
                    class="text-[10px] font-bold text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                    :disabled="applying" @click="emit('remove-entry', entryFor(day.date, meal.value)!.id)">
                    Quitar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <footer class="flex items-center justify-between gap-2 border-t border-gray-100 px-3 py-2 dark:border-neutral-700">
            <p class="text-[10px] text-gray-400">
              {{ plannedMealsFor(day.date) }} {{ plannedMealsFor(day.date) === 1 ? 'comida' : 'comidas' }}
            </p>
            <div class="flex items-center gap-2">
              <button type="button" class="text-[10px] font-bold text-primaryDeep hover:underline disabled:opacity-50 dark:text-primary"
                :disabled="applying" @click="emit('move-day-request', day.date)">
                Mover día
              </button>
              <button type="button" class="text-[10px] font-bold text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                :disabled="applying || plannedMealsFor(day.date) === 0" @click="emit('clear-day', day.date)">
                Vaciar día
              </button>
            </div>
          </footer>
        </article>
      </div>

      <section class="rounded-xl border border-gray-200 dark:border-neutral-700">
        <button type="button" class="flex w-full items-center justify-between gap-3 px-3 py-3 text-left"
          :aria-expanded="chatOpen" @click="chatOpen = !chatOpen">
          <div>
            <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Ajustar esta propuesta por chat</p>
            <p class="text-[11px] text-gray-500 dark:text-neutral-400">
              Pide cambios por día o comida. Nada se guarda hasta aplicar.
            </p>
          </div>
          <span class="text-xs font-bold text-primaryDeep dark:text-primary">{{ chatOpen ? 'Ocultar' : 'Abrir' }}</span>
        </button>

        <div v-if="chatOpen" class="border-t border-gray-100 px-3 py-3 dark:border-neutral-700">
          <div ref="chatLog" class="max-h-56 space-y-2 overflow-y-auto pr-1" aria-live="polite">
            <p v-if="chatMessages.length === 0" class="text-xs text-gray-500 dark:text-neutral-400">
              Prueba: “cambia la cena del martes por algo ligero” o “sube la proteína del almuerzo del jueves”.
            </p>
            <div v-for="(message, index) in chatMessages" :key="`${message.role}-${index}`" class="flex"
              :class="message.role === 'user' ? 'justify-end' : 'justify-start'">
              <div class="max-w-[85%] rounded-2xl px-3 py-2 text-xs"
                :class="message.role === 'user'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-800 dark:bg-neutral-700 dark:text-neutral-100'">
                <p class="whitespace-pre-line">{{ message.content }}</p>
              </div>
            </div>
            <p v-if="chatSending" class="text-xs font-semibold text-gray-500 dark:text-neutral-400">Ajustando la propuesta…</p>
          </div>

          <p v-if="chatError" role="alert" class="mt-2 text-xs font-semibold text-red-500">{{ chatError }}</p>

          <form class="mt-3 flex gap-2" @submit.prevent="submitChat">
            <label :for="chatInputId" class="sr-only">Mensaje para ajustar la propuesta</label>
            <input :id="chatInputId" v-model="chatText" type="text"
              class="form-input min-h-[44px] min-w-0 flex-1 rounded-xl text-sm"
              placeholder="Ej. cambia la cena del martes por algo ligero" :disabled="chatSending" maxlength="500" />
            <button type="submit" class="btn-primary min-h-[44px] shrink-0 rounded-xl px-4 text-sm font-bold disabled:opacity-50"
              :disabled="chatSending || chatText.trim() === ''">
              {{ chatSending ? 'Enviando…' : 'Enviar' }}
            </button>
          </form>
        </div>
      </section>

      <p v-if="error" role="alert" class="text-xs font-semibold text-red-500">{{ error }}</p>
    </div>

    <template #actions>
      <button type="button" class="btn-primary min-h-[44px] w-full rounded-xl text-sm font-bold disabled:opacity-50"
        :disabled="applying" @click="emit('apply')">
        {{ applying ? 'Aplicando…' : `Aplicar semana (${plannedMeals})` }}
      </button>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" class="min-h-[44px] rounded-xl border border-red-200 px-3 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/20"
          :disabled="applying" @click="emit('clear-week')">
          Vaciar propuesta
        </button>
        <button type="button" class="btn-outline min-h-[44px] rounded-xl text-sm font-bold disabled:opacity-50"
          :disabled="applying" @click="emit('cancel')">
          Cancelar
        </button>
      </div>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, useId, watch } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import type { IMealPlan, IMealPlanEntry, MealType } from '@/interfaces/IShopping';
import type { IPreviewChatMessage } from '@/composables/usePreviewChat';
import { formatDayMonth, todayInLima } from '@/utils/shoppingFormat';

const props = defineProps<{
  preview: IMealPlan;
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

const chatInputId = useId();
const chatOpen = ref(false);
const chatText = ref('');
const chatLog = ref<HTMLElement | null>(null);
const draggingMeal = ref<{ date: string; meal: MealType } | null>(null);
const draggingDay = ref<string | null>(null);
const dragOver = ref<string | null>(null);

watch(
  () => props.chatMessages.length,
  async () => {
    await nextTick();
    if (chatLog.value) {
      chatLog.value.scrollTop = chatLog.value.scrollHeight;
    }
  }
);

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

const submitChat = () => {
  const message = chatText.value.trim();

  if (message === '' || props.chatSending) {
    return;
  }

  emit('send-chat', message);
  chatText.value = '';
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
