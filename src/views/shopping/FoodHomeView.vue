<template>
  <div class="space-y-3">
    <header class="flex flex-wrap items-end justify-between gap-2">
      <div>
        <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Alimentación</p>
        <h1 class="mt-0.5 text-2xl font-black tracking-tight text-ink">Hoy</h1>
      </div>
      <p class="text-xs text-ink-muted">{{ todayLabel }}</p>
    </header>

    <div v-if="lastChange" role="status" class="card flex flex-wrap items-center justify-between gap-2 p-3">
      <p class="text-sm text-ink-soft">{{ lastChange.label }} actualizado.</p>
      <Button variant="ghost" size="sm" @click="undoLastChange">Deshacer</Button>
    </div>

    <Card v-if="loading" as="div" padding="md" role="status" class="text-sm text-ink-muted">
      Cargando tu día…
    </Card>

    <template v-else>
      <Card v-if="menuError" as="section" padding="md">
        <p role="alert" class="text-sm text-danger">{{ menuError }}</p>
        <Button variant="outline" class="mt-3" @click="load">Reintentar</Button>
      </Card>

      <template v-else>
        <HomeMealHero v-if="nextMeal" :meal="nextMeal" :eyebrow="heroEyebrow" :updating-id="updatingId"
          @complete="completeMeal" @open-status="openStatusSheet" @plan="planMeal" @open-today="openToday" />

        <Card v-else as="section" padding="md">
          <p class="text-sm font-bold text-ink">
            {{ todayMeals.length === 0 ? 'No hay comidas configuradas' : 'Todo listo por hoy' }}
          </p>
          <p class="mt-1 text-sm text-ink-muted">
            {{ todayMeals.length === 0
              ? 'Elige qué comidas planificas en el menú.'
              : 'No quedan comidas pendientes.' }}
          </p>
          <Button variant="outline" class="mt-3" @click="openMenu">Ver menú</Button>
        </Card>

        <HomeMealList v-if="otherMeals.length > 0" :meals="otherMeals"
          :title="nextMeal ? 'Resto del día' : 'Comidas de hoy'" :updating-id="updatingId"
          @complete="completeMeal" @open-status="openStatusSheet" @plan="planMeal" />

        <HomeWeekStrip v-if="weekDays.length > 0" :days="weekDays" />
      </template>

      <Card as="section" padding="md" aria-labelledby="shopping-heading">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="shopping-heading" class="text-sm font-bold text-ink">Compra del menú</h2>
            <p class="text-2xs text-ink-faint">{{ weekLabel }}</p>
          </div>
          <Button variant="soft" size="sm" @click="openMenuShopping">Ver compra</Button>
        </div>

        <div v-if="spendingError" role="alert" class="mt-3">
          <p class="text-sm text-danger">{{ spendingError }}</p>
          <Button variant="outline" size="sm" class="mt-2" @click="load">Reintentar</Button>
        </div>

        <div v-else class="mt-2 grid grid-cols-3 gap-2 text-sm">
          <div>
            <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Estimado</p>
            <p class="mt-0.5 text-base font-black tabular-nums text-ink">
              {{ spending?.planned_cost !== null && spending?.planned_cost !== undefined
                ? formatMoney(spending.planned_cost)
                : 'Sin estimar' }}
            </p>
          </div>
          <div>
            <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Gasto real</p>
            <p class="mt-0.5 text-base font-black tabular-nums text-ink">
              {{ spending?.actual_spent !== null && spending?.actual_spent !== undefined
                ? formatMoney(spending.actual_spent)
                : 'Sin presupuesto' }}
            </p>
          </div>
          <div>
            <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Diferencia</p>
            <p class="mt-0.5 text-base font-black tabular-nums"
              :class="(spending?.difference ?? 0) > 0 ? 'text-danger' : 'text-action-strong'">
              {{ spending?.difference !== null && spending?.difference !== undefined
                ? `${spending.difference > 0 ? '+' : ''}${formatMoney(spending.difference)}`
                : '—' }}
            </p>
          </div>
        </div>

        <div class="mt-2 flex flex-wrap gap-x-4 border-t border-line-soft pt-1">
          <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart, budget: '1' } }"
            class="inline-flex min-h-11 items-center text-xs font-bold text-action-strong hover:underline">
            Presupuesto
          </router-link>
          <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart } }"
            class="inline-flex min-h-11 items-center text-xs font-bold text-action-strong hover:underline">
            Revisar menú
          </router-link>
          <router-link :to="{ name: 'shopping-compra', query: { week_start: weekStart, sources: 'habits' } }"
            class="inline-flex min-h-11 items-center text-xs font-bold text-action-strong hover:underline">
            Compra por hábitos
          </router-link>
        </div>
      </Card>

    </template>
  </div>

  <HomeStatusSheet v-if="statusEntry" :title="entryTitle(statusEntry)" :selected-status="statusEntry.status"
    @select="setStatusFromSheet" @close="statusEntry = null" />
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import { formatDayMonth, formatMoney, todayInLima } from '@/utils/shoppingFormat';
import { completeStatusFor, type MealEntryStatus } from '@/utils/mealStatus';
import type { IMealPlan, IMealPlanEntry, IMenuSpending, MealType } from '@/interfaces/IShopping';
import type { HomeMeal } from '@/views/shopping/homeMeal';
import Button from '@/components/Button.vue';
import Card from '@/components/Card.vue';
import HomeMealHero from '@/views/shopping/components/HomeMealHero.vue';
import HomeMealList from '@/views/shopping/components/HomeMealList.vue';
import HomeStatusSheet from '@/views/shopping/components/HomeStatusSheet.vue';
import HomeWeekStrip from '@/views/shopping/components/HomeWeekStrip.vue';

const MEALS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];

const router = useRouter();
const toast = useToast();
const today = todayInLima();
const weekStart = mondayOf(today);
const menu = ref<IMealPlan | null>(null);
const spending = ref<IMenuSpending | null>(null);
const loading = ref(true);
const menuError = ref<string | null>(null);
const spendingError = ref<string | null>(null);
const updatingId = ref<number | null>(null);
const statusEntry = ref<IMealPlanEntry | null>(null);
const lastChange = ref<{ entryId: number; previousStatus: MealEntryStatus; label: string } | null>(null);
let undoTimer: ReturnType<typeof setTimeout> | null = null;

const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const todayMeals = computed<HomeMeal[]>(() => {
  if (!menu.value) return [];

  return MEALS
    .filter((meal) => menu.value!.settings.meal_types.includes(meal.value))
    .map((meal) => {
      const entry = menu.value!.entries.find(
        (candidate) => candidate.plan_date === today && candidate.meal_type === meal.value
      ) ?? null;

      return {
        ...meal,
        entry,
        title: entry ? entryTitle(entry) : 'Sin planificar',
        meta: entry ? entryMeta(entry) : 'Agrega una comida para hoy.'
      };
    });
});

const currentMealType = computed<MealType>(() => {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Lima' })
      .format(new Date())
  );

  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  return 'dinner';
});

const nextMeal = computed<HomeMeal | null>(() => {
  const meals = todayMeals.value;
  if (meals.length === 0) return null;

  const start = meals.findIndex((meal) => meal.value === currentMealType.value);
  const ahead = start >= 0 ? meals.slice(start) : meals;
  const needsAction = (meal: HomeMeal) => !meal.entry || meal.entry.status === 'planned';

  return ahead.find(needsAction) ?? meals.find(needsAction) ?? null;
});

const otherMeals = computed(() => {
  const current = nextMeal.value;
  return current ? todayMeals.value.filter((meal) => meal.value !== current.value) : todayMeals.value;
});

const heroEyebrow = computed(() =>
  nextMeal.value?.value === currentMealType.value ? 'Ahora' : 'Siguiente'
);

const weekLabel = computed(() =>
  menu.value
    ? `Semana del ${formatDayMonth(menu.value.week.starts_on)} al ${formatDayMonth(menu.value.week.ends_on)}`
    : 'Semana actual'
);

const todayLabel = computed(() => {
  const date = parseIso(today);
  return `${new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Lima'
  }).format(date)} · ${menu.value?.settings.household_size ?? 2} personas`;
});

const weekDays = computed(() => {
  if (!menu.value) return [];

  const start = parseIso(menu.value.week.starts_on);

  return WEEKDAY_SHORT.map((label, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const iso = isoDate(date);
    const planned = menu.value!.entries.filter((entry) => entry.plan_date === iso).length;

    return {
      iso,
      label,
      planned,
      isToday: iso === today,
      ariaLabel: `${label} ${date.getDate()}, ${planned} comidas`
    };
  });
});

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
  menuError.value = null;
  spendingError.value = null;

  const [menuResult, spendingResult] = await Promise.allSettled([
    MealPlanRepository.show(weekStart),
    MealPlanRepository.spending(weekStart)
  ]);

  if (menuResult.status === 'fulfilled') {
    menu.value = menuResult.value.data.data;
  } else {
    menu.value = null;
    menuError.value = 'No pudimos cargar tu día.';
  }

  if (spendingResult.status === 'fulfilled') {
    spending.value = spendingResult.value.data.data;
  } else {
    spending.value = null;
    spendingError.value = 'No pudimos cargar la compra.';
  }

  loading.value = false;
};

const STATUS_MESSAGES: Record<MealEntryStatus, string> = {
  planned: 'Volviste a pendiente',
  cooked: 'Marcaste la comida como cocinada',
  leftover: 'Marcaste que comiste sobras',
  ate_out: 'Marcaste que comiste fuera',
  skipped: 'Marcaste que no cocinaste'
};

const updateStatus = async (entry: IMealPlanEntry | null, status: MealEntryStatus, undoable = true) => {
  if (!entry || updatingId.value !== null) return;

  const previous = entry.status;
  updatingId.value = entry.id;

  try {
    const { data } = await MealPlanRepository.updateStatus(entry.id, status);
    const index = menu.value?.entries.findIndex((candidate) => candidate.id === entry.id) ?? -1;

    if (menu.value && index >= 0) {
      menu.value.entries[index] = data.data;
    }

    if (undoable) {
      lastChange.value = { entryId: entry.id, previousStatus: previous, label: entryTitle(entry) };

      if (undoTimer) clearTimeout(undoTimer);
      undoTimer = setTimeout(() => {
        lastChange.value = null;
        undoTimer = null;
      }, 6000);
    }

    toast.success(STATUS_MESSAGES[status]);
  } catch {
    toast.error('No pudimos actualizar el estado');
  } finally {
    updatingId.value = null;
  }
};

const completeMeal = (entry: IMealPlanEntry | null) => {
  if (!entry) return;
  void updateStatus(entry, completeStatusFor(entry.kind));
};

const openStatusSheet = (entry: IMealPlanEntry) => {
  statusEntry.value = entry;
};

const setStatusFromSheet = (status: MealEntryStatus) => {
  const entry = statusEntry.value;
  statusEntry.value = null;

  if (entry) void updateStatus(entry, status);
};

const undoLastChange = async () => {
  const change = lastChange.value;
  if (!change) return;

  lastChange.value = null;

  if (undoTimer) {
    clearTimeout(undoTimer);
    undoTimer = null;
  }

  const entry = menu.value?.entries.find((candidate) => candidate.id === change.entryId) ?? null;
  if (entry) await updateStatus(entry, change.previousStatus, false);
};

const planMeal = (meal: MealType) => {
  router.push({ name: 'shopping-menu', query: { week_start: weekStart, date: today, meal } });
};

const openToday = () => router.push({ name: 'shopping-today' });
const openMenu = () => router.push({ name: 'shopping-menu', query: { week_start: weekStart } });
const openMenuShopping = () =>
  router.push({ name: 'shopping-compra', query: { week_start: weekStart, sources: 'menu' } });

function parseIso(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function mondayOf(value: string): string {
  const date = parseIso(value);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return isoDate(date);
}

onBeforeUnmount(() => {
  if (undoTimer) clearTimeout(undoTimer);
});

onMounted(load);
</script>
