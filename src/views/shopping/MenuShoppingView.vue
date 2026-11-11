<template>
  <section>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-gray-900 dark:text-neutral-100">Compra del menú</h2>
        <p class="text-sm text-gray-500 dark:text-neutral-400">{{ weekLabel }}</p>
      </div>
      <router-link :to="{ name: 'shopping-menu', query: { week_start: weekStart } }" class="btn-outline min-h-[44px] px-3 text-sm">
        Volver al menú
      </router-link>
    </div>

    <div v-if="loading" role="status" class="card p-6 text-sm text-gray-500">Calculando la compra…</div>
    <div v-else-if="error" role="alert" class="card p-4">
      <p class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="load">Reintentar</button>
    </div>
    <div v-else-if="plan" class="space-y-4">
      <BudgetStrip :ceiling-state="plan.ceiling_state" :ceiling="plan.ceiling" :estimate="plan.estimate"
        :category-name="plan.ceiling?.category_name ?? null" @choose="goToBudget" />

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
import { formatDayMonth } from '@/utils/shoppingFormat';
import type { IWeeklyPlan } from '@/interfaces/IShopping';
import BudgetStrip from '@/views/shopping/components/BudgetStrip.vue';
import CoveredSection from '@/views/shopping/components/CoveredSection.vue';
import EstimateSummary from '@/views/shopping/components/EstimateSummary.vue';
import PlanLineRow from '@/views/shopping/components/PlanLineRow.vue';

const route = useRoute();
const router = useRouter();

const weekStart = computed(() => String(route.query.week_start ?? ''));
const plan = ref<IWeeklyPlan | null>(null);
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
    const { data } = await MealPlanRepository.shoppingList(weekStart.value);
    plan.value = data.data;
  } catch {
    error.value = 'No pudimos calcular la compra del menú.';
  } finally {
    loading.value = false;
  }
};

const goToBudget = () => {
  router.push({ name: 'shopping' });
};

onMounted(load);
</script>
