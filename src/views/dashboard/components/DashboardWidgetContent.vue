<template>
  <CategoryPareto
    v-if="id === 'pareto'"
    :points="pareto.points"
    :total="pareto.total"
    :categories-for-80="pareto.categoriesFor80"
    :category-count="pareto.categoryCount"
    class="h-full" />
  <BudgetPace
    v-else-if="id === 'pace'"
    :pace="pace"
    class="h-full" />
  <SavingsAccumulated
    v-else-if="id === 'savings'"
    :data="monthlyTrend"
    class="h-full" />
  <SpendTrend
    v-else-if="id === 'trend'"
    :data="monthlyTrend"
    class="h-full" />
  <TopMovements
    v-else-if="id === 'movements'"
    :expenses="topDataExpense"
    :incomes="topDataIncome"
    :total-expense="totalExpense"
    :total-income="totalIncome"
    class="h-full" />
</template>

<script setup lang="ts">
import CategoryPareto from "@/views/dashboard/components/CategoryPareto.vue";
import BudgetPace from "@/views/dashboard/components/BudgetPace.vue";
import SavingsAccumulated from "@/views/dashboard/components/SavingsAccumulated.vue";
import SpendTrend from "@/views/dashboard/components/SpendTrend.vue";
import TopMovements from "@/views/dashboard/components/TopMovements.vue";
import type { DashboardWidgetId } from "@/stores/dashboardLayout";
import type {
  IBudgetPace,
  IMonthlyPoint,
  ParetoResult,
  TopFive
} from "@/interfaces/IDashboard";

defineProps<{
  id: DashboardWidgetId;
  pareto: ParetoResult;
  pace: IBudgetPace | null;
  monthlyTrend: IMonthlyPoint[];
  topDataExpense: TopFive[];
  topDataIncome: TopFive[];
  totalIncome: number;
  totalExpense: number;
}>();
</script>
