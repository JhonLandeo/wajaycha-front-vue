import { ref, watch, type Ref } from "vue";
import DashboardRepository from "@/repositories/DashboardRepository";
import type { ICard, TopFive, IByWeek, IByMonth, IDashboardCategory } from "@/interfaces/IDashboard";

export function useDashboard() {
  const isChecked = ref(false);
  const isCheckedWeekly = ref(false);

  const cardData = ref<ICard[]>([]);
  const topDataExpense = ref<TopFive[]>([]);
  const topDataIncome = ref<TopFive[]>([]);
  const weeklyData = ref<IByWeek[]>([]);
  const monthlyData = ref<IByMonth[]>([]);
  const categoryByTransaction = ref<IDashboardCategory[]>([]);

  const filterDashboard: Ref<{ year: number; month: number }> = ref({
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
  });

  const getKpiData = async () => {
    try {
      const { data } = await DashboardRepository.getKpiData(filterDashboard.value);
      console.log(data)
      cardData.value = data
    } catch (e) {
      console.error(e);
    }
  };

  const getTopData = async () => {
    try {
      const { data } = await DashboardRepository.getTopData(filterDashboard.value);
      topDataExpense.value = data.top_five_expenses;
      topDataIncome.value = data.top_five_incomes;
    } catch (e) {
      console.error(e);
    }
  };

  const getWeeklyData = async () => {
    try {
      const { data } = await DashboardRepository.getWeeklyData({
        ...filterDashboard.value,
        isChecked: isCheckedWeekly.value,
      });
      weeklyData.value = data;
    } catch (e) {
      console.error(e);
    }
  };

  const getMonthlyData = async () => {
    try {
      const { data } = await DashboardRepository.getMonthlyData({
        ...filterDashboard.value,
        isChecked: isChecked.value,
      });
      monthlyData.value = data;
    } catch (e) {
      console.error(e);
    }
  };

  const getTransactionByCategory = async () => {
    try {
      const { data } = await DashboardRepository.getTransactionByCategory(filterDashboard.value);
      categoryByTransaction.value = data;
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAllDashboardData = async () => {
    // Parallelize all HTTP requests to load the dashboard super fast
    await Promise.all([
      getKpiData(),
      getTopData(),
      getWeeklyData(),
      getMonthlyData(),
      getTransactionByCategory()
    ]);
  };

  // Watch filters globally to re-render all graphics when it changes
  watch(filterDashboard, () => {
    fetchAllDashboardData();
  }, { deep: true, immediate: true });

  // Local switch toggles
  watch(isChecked, getMonthlyData);
  watch(isCheckedWeekly, getWeeklyData);

  return {
    filterDashboard,
    isChecked,
    isCheckedWeekly,
    cardData,
    topDataExpense,
    topDataIncome,
    weeklyData,
    monthlyData,
    categoryByTransaction
  };
}
