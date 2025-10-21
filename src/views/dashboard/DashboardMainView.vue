<template>
  <div class="grid grid-cols-2 md:grid-cols-5 gap-4 p-5">
    <FilterDashboard v-model="filterDashboard" />
  </div>
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 p-5">
    <CardExpense v-for="card in cardData" :key="card.title" :title="card.title" :amount="card.amount"
      :typeTransaction="card.type" />
  </div>
  <div class="grid grid-cols-5 gap-4 p-5">
    <div class="shadow-md border col-span-full lg:col-span-2">
      <ExpensesByWeek :dataWeekly="weeklyData" v-model:is-checked-weekly="isCheckedWeekly" />
    </div>

    <div class="shadow-md border col-span-full lg:col-span-3">
      <ExpensesByMonth :dataMonthly="monthlyData" v-model:isChecked="isChecked" />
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
import ExpensesByWeek from "@/views/dashboard/components/ExpensesByWeek.vue";
// import ExpensesByHour from "@/views/dashboard/components/ExpensesByHour.vue";
import TransactionByCategory from "@/views/dashboard/components/TransactionByCategory.vue";
import ExpensesByMonth from "@/views/dashboard/components/ExpensesByMonth.vue";
import RecurringExpenses from "@/views/dashboard/components/RecurringExpenses.vue";
import RecurringIncome from "@/views/dashboard/components/RecurringIncome.vue";
import CardExpense from "@/views/dashboard/components/CardExpense.vue";
import FilterDashboard from "./components/FilterDashboard.vue";
import { ref, watch, type Ref } from "vue";
import DashboardRepository from "@/repositories/DashboardRepository";
import type { ICard } from "./interfaces/ICard";
import type { TopFive } from "./interfaces/ITopTransaction";
import { useAuthStore } from "@/stores/auth";
import { storeToRefs } from "pinia";

const store = useAuthStore()

const isChecked = ref(false)
const isCheckedWeekly = ref(false)
const cardData: Ref<ICard[]> = ref([]);
const topDataExpense: Ref<TopFive[]> = ref([]);
const topDataIncome = ref([]);
const hourlyData = ref([]);
const weeklyData = ref([]);
const monthlyData = ref([]);
const categoryByTransaction = ref([])
const filterDashboard: Ref<{ year: number, month: number, user_id: number | null }> = ref({
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  user_id: null
})

const { auth } = storeToRefs(store)
const userId = auth.value.user.id

async function getDataKpi() {
  try {
    filterDashboard.value.user_id = userId
    const response = await DashboardRepository.getKpiData(filterDashboard.value);
    cardData.value = response.data;
  } catch (error) {
    console.log(error);
  }
}
async function getTopData() {
  try {
    filterDashboard.value.user_id = userId
    const response = await DashboardRepository.getTopData(filterDashboard.value);
    topDataExpense.value = response.data.top_five_expenses;
    topDataIncome.value = response.data.top_five_incomes;
  } catch (error) {
    console.log(error);
  }
}

async function getHourlyData() {
  try {
    filterDashboard.value.user_id = userId
    const response = await DashboardRepository.getHourlyData(filterDashboard.value);
    hourlyData.value = response.data;
  } catch (error) {
    console.log(error);
  }
}

async function getWeeklyData() {
  try {
    const params = {
      ...filterDashboard.value,
      isChecked: isCheckedWeekly.value
    }
    const response = await DashboardRepository.getWeeklyData(params);
    weeklyData.value = response.data;
  } catch (error) {
    console.log(error);
  }
}

async function getMonthly() {
  try {
    const params = {
      ...filterDashboard.value,
      isChecked: isChecked.value
    }
    const response = await DashboardRepository.getMonthlyData(params);
    monthlyData.value = response.data;
  } catch (error) {
    console.log(error);
  }
}

async function getTransactionByCategory() {
  try {
    const response = await DashboardRepository.getTransactionByCategory(filterDashboard.value);
    categoryByTransaction.value = response.data;
  } catch (error) {
    console.log(error);
  }
}


watch(filterDashboard, async () => {
  getDataKpi();
  getHourlyData();
  getMonthly();
  getWeeklyData();
  getTopData();
  getTransactionByCategory();
}, { deep: true });

watch(isChecked, async () => {
  getMonthly();
})

watch(isCheckedWeekly, async () => {
  getWeeklyData();
})


getDataKpi();
getTopData();
getHourlyData();
getWeeklyData();
getMonthly();
getTransactionByCategory();
</script>

<style scoped></style>
