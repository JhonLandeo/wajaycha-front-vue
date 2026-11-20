<template>
  <div class="space-y-3">
    <header class="flex flex-wrap items-end justify-between gap-2">
      <div>
        <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Alimentación</p>
        <h1 class="mt-0.5 text-2xl font-black tracking-tight text-ink">Menú, compras y despensa</h1>
      </div>
      <p class="text-xs text-ink-muted">{{ todayLabel }}</p>
    </header>

    <div v-if="loading" role="status" class="card p-5 text-sm text-ink-muted">Cargando tu alimentación…</div>

    <div v-else class="grid gap-3 lg:grid-cols-2">
      <div class="space-y-3">
        <section class="card p-3" aria-labelledby="today-heading">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 id="today-heading" class="text-sm font-bold text-ink">Hoy</h2>
            <router-link :to="{ name: 'shopping-today' }"
              class="inline-flex min-h-8 items-center text-xs font-bold text-action-strong hover:underline ">
              Ver hoy
            </router-link>
          </div>

          <ul v-if="todayMeals.length > 0" class="mt-2 divide-y divide-line-soft">
            <li v-for="meal in todayMeals" :key="meal.value" class="flex flex-wrap items-center gap-2 py-2">
              <div class="w-16 shrink-0 text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ meal.label }}</div>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-ink">{{ meal.recipe }}</p>
                <p class="truncate text-2xs text-ink-faint">{{ meal.meta }}</p>
              </div>
              <span class="rounded-full bg-surface-hover px-2 py-0.5 text-2xs font-bold uppercase tracking-wide text-ink-muted bg-surface-hover text-ink-soft">
                {{ meal.statusLabel }}
              </span>
            </li>
          </ul>
          <p v-else class="mt-2 text-sm text-ink-muted">
            No hay comidas planificadas.
            <router-link :to="{ name: 'shopping-menu' }"
              class="inline-flex min-h-8 items-center font-bold text-action-strong hover:underline ">
              Planificar
            </router-link>
          </p>
        </section>

        <section class="card p-3" aria-labelledby="shopping-heading">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 id="shopping-heading" class="text-sm font-bold text-ink">Compra de la semana</h2>
              <p class="text-2xs text-ink-faint">{{ weekLabel }}</p>
            </div>
            <router-link :to="{ name: 'shopping-menu-list', query: { week_start: weekStart } }"
              class="inline-flex min-h-8 items-center rounded-lg bg-action px-2.5 text-2xs font-bold text-white hover:bg-action-strong">
              Ver compra
            </router-link>
          </div>
          <div class="mt-2 grid grid-cols-3 gap-2 text-sm">
            <div>
              <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Estimado</p>
              <p class="mt-0.5 text-base font-black tabular-nums text-ink">
                {{ spending?.planned_cost !== null && spending?.planned_cost !== undefined ? formatMoney(spending.planned_cost) : 'Sin estimar' }}
              </p>
            </div>
            <div>
              <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Gasto real</p>
              <p class="mt-0.5 text-base font-black tabular-nums text-ink">
                {{ spending?.actual_spent !== null && spending?.actual_spent !== undefined ? formatMoney(spending.actual_spent) : 'Sin presupuesto' }}
              </p>
            </div>
            <div>
              <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Diferencia</p>
              <p class="mt-0.5 text-base font-black tabular-nums"
                :class="(spending?.difference ?? 0) > 0 ? 'text-danger' : 'text-action-strong '">
                {{ spending?.difference !== null && spending?.difference !== undefined
                  ? `${spending.difference > 0 ? '+' : ''}${formatMoney(spending.difference)}`
                  : '—' }}
              </p>
            </div>
          </div>
          <div class="mt-2 flex flex-wrap gap-3 border-t border-line-soft pt-2 text-xs font-bold text-action-strong border-line ">
            <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart, budget: '1' } }"
              class="inline-flex min-h-8 items-center hover:underline">
              Presupuesto
            </router-link>
            <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart } }"
              class="inline-flex min-h-8 items-center hover:underline">
              Revisar menú
            </router-link>
          </div>
        </section>
      </div>

      <section class="card p-3" aria-labelledby="actions-heading">
        <div class="flex items-center justify-between gap-2">
          <h2 id="actions-heading" class="text-sm font-bold text-ink">Ir a</h2>
          <p class="text-2xs text-ink-faint">Accesos directos</p>
        </div>

        <div class="mt-2 grid grid-cols-2 gap-2">
          <router-link :to="{ name: 'shopping-menu' }"
            class="flex min-h-18 items-center gap-2 rounded-xl border border-line-soft p-2.5 transition-colors hover:border-action/40 hover:bg-action/5 border-line hover:bg-surface-hover">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-action/10 text-action-strong ">
              <v-icon name="hi-shopping-cart" scale="0.7" aria-hidden="true" />
            </span>
            <span class="min-w-0">
              <span class="block text-xs font-bold text-ink">Menú</span>
              <span class="block truncate text-2xs text-ink-faint">{{ menuSummary }}</span>
            </span>
          </router-link>

          <router-link :to="{ name: 'shopping-pantry' }"
            class="flex min-h-18 items-center gap-2 rounded-xl border border-line-soft p-2.5 transition-colors hover:border-action/40 hover:bg-action/5 border-line hover:bg-surface-hover">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success bg-success/10 text-success">
              <v-icon name="fa-boxes" scale="0.7" aria-hidden="true" />
            </span>
            <span class="min-w-0">
              <span class="block text-xs font-bold text-ink">Despensa</span>
              <span class="block truncate text-2xs text-ink-faint">{{ pantrySummary }}</span>
            </span>
          </router-link>

          <router-link :to="{ name: 'shopping-recipes' }"
            class="flex min-h-18 items-center gap-2 rounded-xl border border-line-soft p-2.5 transition-colors hover:border-action/40 hover:bg-action/5 border-line hover:bg-surface-hover">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-info/10 text-info bg-info/10 text-info">
              <v-icon name="fa-edit" scale="0.7" aria-hidden="true" />
            </span>
            <span class="min-w-0">
              <span class="block text-xs font-bold text-ink">Recetario</span>
              <span class="block truncate text-2xs text-ink-faint">{{ recipesSummary }}</span>
            </span>
          </router-link>

          <router-link :to="{ name: 'shopping-habits' }"
            class="flex min-h-18 items-center gap-2 rounded-xl border border-line-soft p-2.5 transition-colors hover:border-action/40 hover:bg-action/5 border-line hover:bg-surface-hover">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-warning bg-warning/10 text-warning">
              <v-icon name="hi-refresh" scale="0.7" aria-hidden="true" />
            </span>
            <span class="min-w-0">
              <span class="block text-xs font-bold text-ink">Hábitos</span>
              <span class="block truncate text-2xs text-ink-faint">{{ habitsSummary }}</span>
            </span>
          </router-link>
        </div>

        <div class="mt-2 flex flex-wrap gap-3 border-t border-line-soft pt-2 text-xs font-bold text-action-strong border-line ">
          <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart, budget: '1' } }"
            class="inline-flex min-h-8 items-center hover:underline">
            Presupuesto de comida
          </router-link>
          <router-link :to="{ name: 'shopping-plan' }" class="inline-flex min-h-8 items-center hover:underline">
            Lista por hábitos
          </router-link>
        </div>
      </section>
    </div>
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
  return count > 0 ? `${count} ${count === 1 ? 'comida' : 'comidas'}` : 'Sin comidas';
});

const pantrySummary = computed(() =>
  pantryCount.value > 0 ? `${pantryCount.value} ${pantryCount.value === 1 ? 'producto' : 'productos'}` : 'Sin productos'
);

const recipesSummary = computed(() =>
  recipeCount.value > 0 ? `${recipeCount.value} ${recipeCount.value === 1 ? 'receta' : 'recetas'}` : 'Sin recetas'
);

const habitsSummary = computed(() =>
  habitCount.value > 0 ? `${habitCount.value} ${habitCount.value === 1 ? 'básico' : 'básicos'}` : 'Sin hábitos'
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
