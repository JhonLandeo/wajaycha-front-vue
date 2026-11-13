<template>
  <section>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-gray-900 dark:text-neutral-100">Compra del menú</h2>
        <p class="text-sm text-gray-500 dark:text-neutral-400">{{ weekLabel }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-outline min-h-[44px] px-3 text-sm" @click="shareShopping">Compartir compra</button>
        <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart } }" class="btn-outline min-h-[44px] px-3 text-sm">
          Volver al menú
        </router-link>
      </div>
    </div>

    <div v-if="loading" role="status" class="card p-6 text-sm text-gray-500">Calculando la compra…</div>
    <div v-else-if="error" role="alert" class="card p-4">
      <p class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="load">Reintentar</button>
    </div>
    <div v-else-if="plan" class="space-y-4">
      <BudgetStrip :ceiling-state="plan.ceiling_state" :ceiling="plan.ceiling" :estimate="plan.estimate"
        :category-name="plan.ceiling?.category_name ?? null" @choose="goToBudget" />

      <section v-if="spending" class="card p-4" aria-label="Gasto real vs menú">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Gasto real vs menú</p>
            <p class="mt-1 text-sm text-gray-600 dark:text-neutral-300">
              El gasto real incluye toda la comida de tus categorías, no solo este menú.
            </p>
          </div>
          <p v-if="spending.weekly_target !== null" class="text-xs font-semibold text-gray-500 dark:text-neutral-400">
            Objetivo semanal {{ formatMoney(spending.weekly_target) }}
          </p>
        </div>

        <dl class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <dt class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Estimado menú</dt>
            <dd class="mt-0.5 text-lg font-black tabular-nums text-gray-900 dark:text-neutral-100">
              {{ spending.planned_cost !== null ? formatMoney(spending.planned_cost) : 'Sin estimar' }}
            </dd>
            <p v-if="spending.planned_cost === null" class="text-[11px] text-gray-400">
              Faltan precios para calcularlo.
            </p>
          </div>
          <div>
            <dt class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Gasto real de comida</dt>
            <dd class="mt-0.5 text-lg font-black tabular-nums text-gray-900 dark:text-neutral-100">
              {{ spending.actual_spent !== null ? formatMoney(spending.actual_spent) : 'Sin presupuesto' }}
            </dd>
            <p v-if="spending.actual_spent === null" class="text-[11px] text-gray-400">
              Configura tu presupuesto de comida.
            </p>
          </div>
          <div>
            <dt class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Diferencia</dt>
            <dd class="mt-0.5 text-lg font-black tabular-nums"
              :class="(spending.difference ?? 0) > 0 ? 'text-red-600 dark:text-red-400' : 'text-primaryDeep dark:text-primary'">
              {{ spending.difference === null ? '—' : `${spending.difference > 0 ? '+' : ''}${formatMoney(spending.difference)}` }}
            </dd>
            <p v-if="spending.is_partial && spending.planned_cost !== null" class="text-[11px] text-amber-600">
              Estimado parcial: faltan {{ spending.unpriced_lines }} líneas con precio.
            </p>
          </div>
        </dl>
      </section>

      <EstimateSummary :estimate="plan.estimate" />

      <ul v-if="plan.lines.length > 0" class="divide-y divide-gray-100 dark:divide-neutral-700">
        <PlanLineRow v-for="line in plan.lines" :key="line.product_id" :line="line" />
      </ul>
      <p v-else-if="plan.covered.length === 0" class="card p-6 text-sm text-gray-500 dark:text-neutral-400">
        No hay comidas planificadas para esta semana. Vuelve al menú y agrega algunas.
      </p>
      <p v-else class="card p-4 text-sm text-gray-600 dark:text-neutral-300">
        Tu despensa cubre todo lo del menú de esta semana.
      </p>

      <CoveredSection :items="plan.covered" />
    </div>
  </section>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import { formatDayMonth, formatMoney, formatQuantity } from '@/utils/shoppingFormat';
import { shareOnWhatsApp } from '@/utils/whatsappShare';
import type { IMenuSpending, IWeeklyPlan } from '@/interfaces/IShopping';
import BudgetStrip from '@/views/shopping/components/BudgetStrip.vue';
import CoveredSection from '@/views/shopping/components/CoveredSection.vue';
import EstimateSummary from '@/views/shopping/components/EstimateSummary.vue';
import PlanLineRow from '@/views/shopping/components/PlanLineRow.vue';

const route = useRoute();
const router = useRouter();

const weekStart = computed(() => String(route.query.week_start ?? ''));
const plan = ref<IWeeklyPlan | null>(null);
const spending = ref<IMenuSpending | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);

const weekLabel = computed(() =>
  plan.value
    ? `Semana del ${formatDayMonth(plan.value.week.starts_on)} al ${formatDayMonth(plan.value.week.ends_on)}`
    : ''
);

const load = async () => {
  loading.value = true;
  error.value = null;

  try {
    const [planResponse, spendingResponse] = await Promise.all([
      MealPlanRepository.shoppingList(weekStart.value),
      MealPlanRepository.spending(weekStart.value)
    ]);
    plan.value = planResponse.data.data;
    spending.value = spendingResponse.data.data;
  } catch {
    error.value = 'No pudimos calcular la compra del menú.';
  } finally {
    loading.value = false;
  }
};

const shareShopping = () => {
  if (!plan.value) return;

  const lines = [ `Compra de la semana · ${weekLabel.value}` ];

  for (const line of plan.value.lines) {
    const cost = line.price?.estimated_cost;
    lines.push(`- ${line.product_name}: ${formatQuantity(line.to_buy_quantity, line.unit)}${cost ? ` · ${formatMoney(cost)}` : ''}`);
  }

  if (plan.value.lines.length === 0) {
    lines.push('No hay compras pendientes.');
  }

  if (plan.value.estimate?.total !== null && plan.value.estimate?.total !== undefined) {
    lines.push('', `Total estimado: ${formatMoney(plan.value.estimate.total)}`);
  }

  lines.push('Fuente: menú semanal de Wajaycha.');
  shareOnWhatsApp(lines.join('\n'));
};

const goToBudget = () => {
  router.push({ name: 'shopping-menu', query: { week_start: weekStart.value, budget: '1' } });
};

onMounted(load);
</script>
