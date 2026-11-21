<template>
  <section>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-ink">{{ dayTitle }}</h2>
        <p class="text-sm text-ink-muted">{{ todayLabel }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart } }"
          class="inline-flex min-h-11 items-center justify-center rounded-2xl border border-line px-3 text-sm font-bold text-ink-soft hover:bg-surface-hover">
          Ver menú
        </router-link>
        <router-link :to="{ name: 'shopping-compra', query: { week_start: weekStart, sources: 'menu' } }"
          class="inline-flex min-h-11 items-center justify-center rounded-2xl border border-line px-3 text-sm font-bold text-ink-soft hover:bg-surface-hover">
          Compra del menú
        </router-link>
      </div>
    </div>

    <div v-if="loading" role="status" class="card p-6 text-sm text-ink-muted">Cargando el menú de hoy…</div>
    <div v-else-if="error" role="alert" class="card p-4">
      <p class="text-sm text-danger">{{ error }}</p>
      <Button variant="outline" type="button" class="mt-3 min-h-11" @click="load">Reintentar</Button>
    </div>
    <div v-else-if="!isPlannedDay" class="card p-6 text-sm text-ink-muted">
      Hoy no es un día de planificación. Puedes activarlo en Configurar, dentro de Menú.
    </div>
    <div v-else class="space-y-3">
      <article v-for="meal in activeMeals" :key="meal.value" class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ meal.label }}</p>
            <template v-if="entryFor(meal.value)">
              <div class="mt-1 flex flex-wrap items-center gap-2">
                <h3 class="text-base font-bold text-ink">
                  {{ entryTitle(entryFor(meal.value)!) }}
                </h3>
                <span class="rounded-full bg-surface-hover px-2 py-0.5 text-2xs font-bold uppercase tracking-wide text-ink-muted bg-surface-hover text-ink-soft">
                  {{ entryFor(meal.value)!.status_label }}
                </span>
              </div>
              <p class="mt-1 text-xs text-ink-muted">{{ entryMeta(entryFor(meal.value)!) }}</p>
            </template>
            <p v-else class="mt-2 text-sm text-ink-faint">No hay una comida planificada para hoy.</p>
          </div>
          <router-link v-if="!entryFor(meal.value)" :to="{ name: 'shopping-menu', query: { week_start: weekStart } }"
            class="inline-flex min-h-8 items-center text-xs font-bold text-action-strong hover:underline ">
            Planificar
          </router-link>
        </div>

        <div v-if="entryFor(meal.value)" class="mt-3 flex flex-wrap gap-1.5">
          <button v-for="option in MEAL_STATUS_OPTIONS" :key="option.value" type="button"
            class="min-h-10 rounded-xl border px-2.5 text-2xs font-bold transition-colors disabled:opacity-50"
            :class="entryFor(meal.value)!.status === option.value
              ? 'border-action bg-action/10 text-action-strong '
              : 'border-line text-ink-muted hover:bg-surface-raised border-line text-ink-muted hover:bg-surface-hover'"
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
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useToast } from 'vue-toastification';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import { todayInLima } from '@/utils/shoppingFormat';
import { MEAL_STATUS_OPTIONS, type MealEntryStatus } from '@/utils/mealStatus';
import type { IMealPlan, IMealPlanEntry, MealType } from '@/interfaces/IShopping';
import Button from "@/components/Button.vue";

const MEALS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];

const route = useRoute();
const toast = useToast();
const selectedDate = computed(() => {
  const value = route.query.date;
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : todayInLima();
});
const weekStart = computed(() => mondayOf(selectedDate.value));
const menu = ref<IMealPlan | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const updatingId = ref<number | null>(null);

const activeMeals = computed(() =>
  MEALS.filter((meal) => menu.value?.settings.meal_types.includes(meal.value))
);

const isPlannedDay = computed(() => {
  const weekday = isoWeekday(selectedDate.value);
  return menu.value?.settings.plan_weekdays.includes(weekday) ?? false;
});

const todayLabel = computed(() => {
  const date = parseIso(selectedDate.value);
  return new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Lima'
  }).format(date);
});

const dayTitle = computed(() => {
  if (selectedDate.value === todayInLima()) return 'Hoy';

  const label = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    timeZone: 'America/Lima'
  }).format(parseIso(selectedDate.value));

  return label.charAt(0).toUpperCase() + label.slice(1);
});

const entryFor = (meal: MealType): IMealPlanEntry | null =>
  menu.value?.entries.find((entry) => entry.plan_date === selectedDate.value && entry.meal_type === meal) ?? null;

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
    const { data } = await MealPlanRepository.show(weekStart.value);
    menu.value = data.data;
  } catch {
    error.value = 'No pudimos cargar el menú de hoy.';
  } finally {
    loading.value = false;
  }
};

const mark = async (entry: IMealPlanEntry, status: MealEntryStatus) => {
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

watch(selectedDate, () => {
  void load();
});

onMounted(load);
</script>
