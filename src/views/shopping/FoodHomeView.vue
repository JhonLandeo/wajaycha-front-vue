<template>
  <div class="space-y-5">
    <header>
      <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Alimentación</p>
      <h1 class="mt-1 text-2xl font-black tracking-tight text-gray-900 dark:text-neutral-100">Menú, compras y despensa</h1>
      <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">{{ todayLabel }}</p>
    </header>

    <div v-if="loading" role="status" class="card p-6 text-sm text-gray-500">Cargando tu alimentación…</div>

    <template v-else>
      <section class="card p-4" aria-labelledby="today-heading">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="today-heading" class="text-sm font-bold text-gray-900 dark:text-neutral-100">Hoy</h2>
            <p class="text-xs text-gray-400">Lo que toca comer y cómo va.</p>
          </div>
          <router-link :to="{ name: 'shopping-today' }"
            class="inline-flex min-h-[32px] items-center text-xs font-bold text-primaryDeep hover:underline dark:text-primary">
            Ver hoy
          </router-link>
        </div>

        <ul v-if="todayMeals.length > 0" class="mt-3 divide-y divide-gray-100 dark:divide-neutral-700">
          <li v-for="meal in todayMeals" :key="meal.value" class="flex flex-wrap items-center gap-2 py-2.5">
            <div class="w-20 shrink-0 text-[10px] font-bold uppercase tracking-wider text-gray-400">{{ meal.label }}</div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-gray-900 dark:text-neutral-100">{{ meal.recipe }}</p>
              <p class="text-[11px] text-gray-400">{{ meal.meta }}</p>
            </div>
            <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:bg-neutral-700 dark:text-neutral-300">
              {{ meal.statusLabel }}
            </span>
          </li>
        </ul>
        <p v-else class="mt-3 text-sm text-gray-500 dark:text-neutral-400">
          No hay comidas planificadas para hoy.
          <router-link :to="{ name: 'shopping-menu' }" class="font-bold text-primaryDeep hover:underline dark:text-primary">
            Planificar
          </router-link>
        </p>
      </section>

      <section aria-labelledby="actions-heading">
        <h2 id="actions-heading" class="mb-2 text-sm font-bold text-gray-900 dark:text-neutral-100">Ir a</h2>
        <div class="grid gap-3 sm:grid-cols-2">
          <router-link :to="{ name: 'shopping-menu' }" class="card flex min-h-[92px] items-center gap-3 p-4 transition-colors hover:border-primary/40">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primaryDeep dark:text-primary">
              <v-icon name="hi-shopping-cart" scale="0.9" aria-hidden="true" />
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-bold text-gray-900 dark:text-neutral-100">Menú semanal</span>
              <span class="block text-xs text-gray-400">{{ menuSummary }}</span>
            </span>
            <v-icon name="hi-chevron-right" scale="0.7" class="ml-auto shrink-0 text-gray-300" aria-hidden="true" />
          </router-link>

          <router-link :to="{ name: 'shopping-pantry' }" class="card flex min-h-[92px] items-center gap-3 p-4 transition-colors hover:border-primary/40">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
              <v-icon name="fa-boxes" scale="0.9" aria-hidden="true" />
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-bold text-gray-900 dark:text-neutral-100">Despensa</span>
              <span class="block text-xs text-gray-400">{{ pantrySummary }}</span>
            </span>
            <v-icon name="hi-chevron-right" scale="0.7" class="ml-auto shrink-0 text-gray-300" aria-hidden="true" />
          </router-link>

          <router-link :to="{ name: 'shopping-recipes' }" class="card flex min-h-[92px] items-center gap-3 p-4 transition-colors hover:border-primary/40">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
              <v-icon name="fa-edit" scale="0.9" aria-hidden="true" />
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-bold text-gray-900 dark:text-neutral-100">Recetario</span>
              <span class="block text-xs text-gray-400">{{ recipesSummary }}</span>
            </span>
            <v-icon name="hi-chevron-right" scale="0.7" class="ml-auto shrink-0 text-gray-300" aria-hidden="true" />
          </router-link>

          <router-link :to="{ name: 'shopping-habits' }" class="card flex min-h-[92px] items-center gap-3 p-4 transition-colors hover:border-primary/40">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
              <v-icon name="hi-refresh" scale="0.9" aria-hidden="true" />
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-bold text-gray-900 dark:text-neutral-100">Hábitos</span>
              <span class="block text-xs text-gray-400">{{ habitsSummary }}</span>
            </span>
            <v-icon name="hi-chevron-right" scale="0.7" class="ml-auto shrink-0 text-gray-300" aria-hidden="true" />
          </router-link>
        </div>
      </section>

      <section class="card p-4" aria-labelledby="shopping-heading">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="shopping-heading" class="text-sm font-bold text-gray-900 dark:text-neutral-100">Compra de la semana</h2>
            <p class="mt-1 text-xs text-gray-400">{{ weekLabel }}</p>
          </div>
          <router-link :to="{ name: 'shopping-menu-list', query: { week_start: weekStart } }"
            class="inline-flex min-h-[36px] items-center rounded-xl bg-primary px-3 text-xs font-bold text-white hover:bg-primaryDeep">
            Ver compra
          </router-link>
        </div>
        <div class="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Estimado</p>
            <p class="mt-0.5 text-lg font-black tabular-nums text-gray-900 dark:text-neutral-100">
              {{ spending?.planned_cost !== null && spending?.planned_cost !== undefined ? formatMoney(spending.planned_cost) : 'Sin estimar' }}
            </p>
          </div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Gasto real</p>
            <p class="mt-0.5 text-lg font-black tabular-nums text-gray-900 dark:text-neutral-100">
              {{ spending?.actual_spent !== null && spending?.actual_spent !== undefined ? formatMoney(spending.actual_spent) : 'Sin presupuesto' }}
            </p>
          </div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Diferencia</p>
            <p class="mt-0.5 text-lg font-black tabular-nums"
              :class="(spending?.difference ?? 0) > 0 ? 'text-red-600 dark:text-red-400' : 'text-primaryDeep dark:text-primary'">
              {{ spending?.difference !== null && spending?.difference !== undefined
                ? `${spending.difference > 0 ? '+' : ''}${formatMoney(spending.difference)}`
                : '—' }}
            </p>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-3 text-xs font-bold text-primaryDeep dark:text-primary">
          <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart, budget: '1' } }"
            class="inline-flex min-h-[32px] items-center hover:underline">
            Presupuesto de comida
          </router-link>
          <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart } }"
            class="inline-flex min-h-[32px] items-center hover:underline">
            Revisar menú
          </router-link>
        </div>
      </section>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import RecipeRepository from '@/repositories/RecipeRepository';
import ShoppingRepository from '@/repositories/ShoppingRepository';
import { formatDayMonth, formatMoney, todayInLima } from '@/utils/shoppingFormat';
import type { IMealPlan, IMealPlanEntry, IMenuSpending, MealType } from '@/interfaces/IShopping';

const MEALS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];

const today = todayInLima();
const weekStart = mondayOf(today);
const menu = ref<IMealPlan | null>(null);
const spending = ref<IMenuSpending | null>(null);
const pantryCount = ref(0);
const recipeCount = ref(0);
const habitCount = ref(0);
const loading = ref(true);

const todayMeals = computed(() => {
  if (!menu.value) return [];
  return MEALS
    .filter((meal) => menu.value!.settings.meal_types.includes(meal.value))
    .map((meal) => {
      const entry = menu.value!.entries.find((candidate) => candidate.plan_date === today && candidate.meal_type === meal.value) ?? null;
      return entry ? { ...meal, ...present(entry) } : null;
    })
    .filter((meal): meal is NonNullable<typeof meal> => meal !== null);
});

const menuSummary = computed(() => {
  const count = menu.value?.entries.length ?? 0;
  return count > 0
    ? `${count} ${count === 1 ? 'comida planificada' : 'comidas planificadas'} esta semana`
    : 'Sin comidas planificadas';
});

const pantrySummary = computed(() =>
  pantryCount.value > 0
    ? `${pantryCount.value} ${pantryCount.value === 1 ? 'producto' : 'productos'} en casa`
    : 'Sin productos en casa'
);

const recipesSummary = computed(() =>
  recipeCount.value > 0
    ? `${recipeCount.value} ${recipeCount.value === 1 ? 'receta disponible' : 'recetas disponibles'}`
    : 'Sin recetas todavía'
);

const habitsSummary = computed(() =>
  habitCount.value > 0
    ? `${habitCount.value} ${habitCount.value === 1 ? 'producto básico' : 'productos básicos'}`
    : 'Sin hábitos declarados'
);

const weekLabel = computed(() =>
  menu.value ? `Semana del ${formatDayMonth(menu.value.week.starts_on)} al ${formatDayMonth(menu.value.week.ends_on)}` : 'Semana actual'
);

const todayLabel = computed(() => {
  const date = parseIso(today);
  return `${new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Lima' }).format(date)} · ${menu.value?.settings.household_size ?? 2} personas`;
});

const present = (entry: IMealPlanEntry) => ({
  recipe: entry.kind === 'eat_out' ? 'Comer fuera' : entry.kind === 'free' ? 'Comida libre' : (entry.recipe?.name ?? entry.leftover_from?.recipe_name ?? 'Receta'),
  meta: entry.kind === 'leftover'
    ? `${entry.servings} porc. · sobras`
    : entry.kind === 'eat_out' || entry.kind === 'free'
      ? entry.kind_label
      : `${entry.servings} porc. · cocina ${entry.cook_servings}`,
  statusLabel: entry.status_label
});

const load = async () => {
  loading.value = true;

  const [menuResult, spendingResult, pantryResult, recipesResult, habitsResult] = await Promise.allSettled([
    MealPlanRepository.show(weekStart),
    MealPlanRepository.spending(weekStart),
    ShoppingRepository.pantryItems(),
    RecipeRepository.index(),
    ShoppingRepository.habits()
  ]);

  if (menuResult.status === 'fulfilled') menu.value = menuResult.value.data.data;
  if (spendingResult.status === 'fulfilled') spending.value = spendingResult.value.data.data;
  if (pantryResult.status === 'fulfilled') pantryCount.value = (pantryResult.value.data as { data: unknown[] }).data.length;
  if (recipesResult.status === 'fulfilled') recipeCount.value = recipesResult.value.data.data.length;
  if (habitsResult.status === 'fulfilled') habitCount.value = (habitsResult.value.data as { data: unknown[] }).data.length;

  loading.value = false;
};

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

onMounted(load);
</script>
