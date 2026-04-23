<template>
  <div class="grid grid-cols-2 md:grid-cols-5 gap-4 p-5">
    <FilterDashboard v-model="filterDashboard" />
  </div>
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 p-5">
    <CardMovements v-for="card in cardData" :key="card.title" :title="card.title" :amount="card.amount"
      :typeTransaction="card.type" />
  </div>
  <div class="grid grid-cols-5 gap-4 p-5">
    <div class="shadow-md border col-span-full lg:col-span-2">
      <MovementsByWeek :dataWeekly="weeklyData" v-model:is-checked-weekly="isCheckedWeekly" />
    </div>

    <div class="shadow-md border col-span-full lg:col-span-3">
      <MovementsByMonth :dataMonthly="monthlyData" v-model:isChecked="isChecked" />
    </div>
  </div>
  <div class="grid grid-cols-8 gap-4 p-5">
    <div class="shadow-md border col-span-full lg:col-span-4">
      <TransactionByCategory :data="categoryByTransaction" />
    </div>
    <div class="shadow-md border col-span-full md:col-span-4 lg:col-span-2">
      <RecurringExpenses :topData="topDataExpense" />
    </div>
    <div class="shadow-md border col-span-full md:col-span-4 lg:col-span-2">
      <RecurringIncome :topData="topDataIncome" />
    </div>

  </div>


</template>

<script setup lang="ts">
import MovementsByWeek from "@/views/dashboard/components/MovementsByWeek.vue";
import TransactionByCategory from "@/views/dashboard/components/TransactionByCategory.vue";
import MovementsByMonth from "@/views/dashboard/components/MovementsByMonth.vue";
import RecurringExpenses from "@/views/dashboard/components/RecurringExpenses.vue";
import RecurringIncome from "@/views/dashboard/components/RecurringIncome.vue";
import CardMovements from "@/views/dashboard/components/CardMovements.vue";
import FilterDashboard from "./components/FilterDashboard.vue";

import { useDashboard } from "@/composables/useDashboard";

const {
  filterDashboard,
  isChecked,
  isCheckedWeekly,
  cardData,
  topDataExpense,
  topDataIncome,
  weeklyData,
  monthlyData,
  categoryByTransaction
} = useDashboard();
</script>

<style scoped></style>
