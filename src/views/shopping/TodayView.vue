<template>
  <section>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-gray-900 dark:text-neutral-100">Hoy</h2>
        <p class="text-sm text-gray-500 dark:text-neutral-400">{{ todayLabel }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart } }"
          class="btn-outline min-h-[44px] px-3 text-sm">
          Ver menú
        </router-link>
        <router-link :to="{ name: 'shopping-menu-list', query: { week_start: weekStart } }"
          class="btn-outline min-h-[44px] px-3 text-sm">
          Ver compra
        </router-link>
      </div>
    </div>

    <div v-if="loading" role="status" class="card p-6 text-sm text-gray-500">Cargando el menú de hoy…</div>
    <div v-else-if="error" role="alert" class="card p-4">
      <p class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="load">Reintentar</button>
    </div>
    <div v-else-if="!isPlannedDay" class="card p-6 text-sm text-gray-500 dark:text-neutral-400">
      Hoy no es un día de planificación. Puedes activarlo en Configurar, dentro de Menú.
    </div>
    <div v-else class="space-y-3">
      <article v-for="meal in activeMeals" :key="meal.value" class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">{{ meal.label }}</p>
            <template v-if="entryFor(meal.value)">
              <div class="mt-1 flex flex-wrap items-center gap-2">
                <h3 class="text-base font-bold text-gray-900 dark:text-neutral-100">
                  {{ entryTitle(entryFor(meal.value)!) }}
                </h3>
                <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:bg-neutral-700 dark:text-neutral-300">
                  {{ entryFor(meal.value)!.status_label }}
                </span>
              </div>
              <p class="mt-1 text-xs text-gray-500 dark:text-neutral-400">{{ entryMeta(entryFor(meal.value)!) }}</p>
            </template>
            <p v-else class="mt-2 text-sm text-gray-400">No hay una comida planificada para hoy.</p>
          </div>
          <router-link v-if="!entryFor(meal.value)" :to="{ name: 'shopping-menu', query: { week_start: weekStart } }"
            class="inline-flex min-h-[32px] items-center text-xs font-bold text-primaryDeep hover:underline dark:text-primary">
            Planificar
          </router-link>
        </div>

        <div v-if="entryFor(meal.value)" class="mt-3 flex flex-wrap gap-1.5">
          <button v-for="option in STATUS_OPTIONS" :key="option.value" type="button"
            class="min-h-[40px] rounded-xl border px-2.5 text-[11px] font-bold transition-colors disabled:opacity-50"
            :class="entryFor(meal.value)!.status === option.value
              ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary'
              : 'border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-700/30'"
            :disabled="updatingId === entryFor(meal.value)!.id"
            @click="mark(entryFor(meal.value)!, option.value)">
            {{ option.label }}
          </button>
        </div>
      </article>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useToast } from 'vue-toastification';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import { todayInLima } from '@/utils/shoppingFormat';
import type { IMealPlan, IMealPlanEntry, MealType } from '@/interfaces/IShopping';

type EntryStatus = 'planned' | 'cooked' | 'leftover' | 'ate_out' | 'skipped';

const MEALS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];

const STATUS_OPTIONS: { value: EntryStatus; label: string }[] = [
  { value: 'planned', label: 'Pendiente' },
  { value: 'cooked', label: 'Cociné' },
  { value: 'leftover', label: 'Comí sobras' },
  { value: 'ate_out', label: 'Comí fuera' },
  { value: 'skipped', label: 'No cociné' }
];

const toast = useToast();
const today = todayInLima();
const weekStart = mondayOf(today);
const menu = ref<IMealPlan | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const updatingId = ref<number | null>(null);

const activeMeals = computed(() =>
  MEALS.filter((meal) => menu.value?.settings.meal_types.includes(meal.value))
);

const isPlannedDay = computed(() => {
  const weekday = isoWeekday(today);
  return menu.value?.settings.plan_weekdays.includes(weekday) ?? false;
});

const todayLabel = computed(() => {
  const date = parseIso(today);
  return new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Lima'
  }).format(date);
});

const entryFor = (meal: MealType): IMealPlanEntry | null =>
  menu.value?.entries.find((entry) => entry.plan_date === today && entry.meal_type === meal) ?? null;

const entryTitle = (entry: IMealPlanEntry): string => {
  if (entry.kind === 'eat_out') return 'Comer fuera';
  if (entry.kind === 'free') return 'Comida libre';
  return entry.recipe?.name ?? entry.leftover_from?.recipe_name ?? 'Receta';
};

const entryMeta = (entry: IMealPlanEntry): string => {
  if (entry.kind === 'eat_out' || entry.kind === 'free') return entry.kind_label;
  if (entry.kind === 'leftover') {
    return `${entry.servings} porc. · sobras de ${entry.leftover_from ? entry.leftover_from.recipe_name : 'otra comida'}`;
  }
  return `${entry.servings} porc. · cocina ${entry.cook_servings}`;
};

const load = async () => {
  loading.value = true;
  error.value = null;

  try {
    const { data } = await MealPlanRepository.show(weekStart);
    menu.value = data.data;
  } catch {
    error.value = 'No pudimos cargar el menú de hoy.';
  } finally {
    loading.value = false;
  }
};

const mark = async (entry: IMealPlanEntry, status: EntryStatus) => {
  if (updatingId.value !== null) return;

  updatingId.value = entry.id;

  try {
    const { data } = await MealPlanRepository.updateStatus(entry.id, status);
    const index = menu.value?.entries.findIndex((candidate) => candidate.id === entry.id) ?? -1;
    if (menu.value && index >= 0) {
      menu.value.entries[index] = data.data;
    }
    toast.success('Estado actualizado');
  } catch {
    toast.error('No pudimos actualizar el estado');
  } finally {
    updatingId.value = null;
  }
};

function parseIso(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isoWeekday(value: string): number {
  return ((parseIso(value).getDay() + 6) % 7) + 1;
}

function mondayOf(value: string): string {
  const date = parseIso(value);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return isoDate(date);
}

onMounted(load);
</script>
