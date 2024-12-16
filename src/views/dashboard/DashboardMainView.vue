<template>
  <div class="grid grid-cols-5 gap-4 p-10">
    <CardExpense
      v-for="card in cardData"
      :key="card.title"
      :title="card.title"
      :amount="card.amount"
      :typeTransaction="card.type"
    />
  </div>
  <div class="grid grid-cols-2 gap-4 p-10">
    <div class="shadow-md border">
      <ExpensesByWeek :dataWeekly="weeklyData" />
    </div>

    <div class="shadow-md border">
      <ExpensesByMonth :dataMonthly="monthlyData" />
    </div>
  </div>
  <div class="grid grid-cols-3 gap-4 p-10">
    <div class="shadow-md border">
      <RecurringExpenses :topData="topDataExpense" />
    </div>
    <div class="shadow-md border">
      <RecurringIncome :topData="topDataIncome" />
    </div>
    <div class="shadow-md border">
      <ExpensesByHour :dataHourly="hourlyData" />
    </div>
  </div>
</template>

<script setup lang="ts">
import ExpensesByWeek from "@/views/dashboard/components/ExpensesByWeek.vue";
import ExpensesByHour from "@/views/dashboard/components/ExpensesByHour.vue";
import ExpensesByMonth from "@/views/dashboard/components/ExpensesByMonth.vue";
import RecurringExpenses from "@/views/dashboard/components/RecurringExpenses.vue";
import RecurringIncome from "@/views/dashboard/components/RecurringIncome.vue";
import CardExpense from "@/views/dashboard/components/CardExpense.vue";
import { ref } from "vue";
import ExpenseRepository from "@/repositories/ExpensesRepository";
import { useCounterStore } from "@/stores/counter";

const { count } = useCounterStore();
const cardData = ref([]);
const topDataExpense = ref([]);
const topDataIncome = ref([]);
const hourlyData = ref([]);
const weeklyData = ref([]);
const monthlyData = ref([]);

async function getDataKpi() {
  try {
    const response = await ExpenseRepository.getKpiData();
    cardData.value = response.data;
  } catch (error) {
    console.log(error);
  }
}
async function getTopData() {
  try {
    const response = await ExpenseRepository.getTopData();
    topDataExpense.value = response.data.top_five_expenses;
    topDataIncome.value = response.data.top_five_incomes;
  } catch (error) {}
}

async function getHourlyData() {
  try {
    const response = await ExpenseRepository.getHourlyData();
    hourlyData.value = response.data;
  } catch (error) {}
}

async function getWeeklyData() {
  try {
    const response = await ExpenseRepository.getWeeklyData();
    weeklyData.value = response.data;
  } catch (error) {}
}

async function getMonthly() {
  try {
    const response = await ExpenseRepository.getMonthlyData();
    monthlyData.value = response.data;
  } catch (error) {}
}

getDataKpi();
getTopData();
getHourlyData();
getWeeklyData();
getMonthly();
</script>

<style scoped>
</style>
