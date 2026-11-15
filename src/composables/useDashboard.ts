import { computed, ref, watch, type Ref } from "vue";
import DashboardRepository from "@/repositories/DashboardRepository";
import type {
  IBudgetPace,
  IByMonth,
  ICard,
  IDashboardCategory,
  IDashboardFilter,
  IDashboardKpi,
  ParetoResult,
  TopFive
} from "@/interfaces/IDashboard";
import {
  buildPareto,
  monthlySeries,
  percentChange,
  previousPeriod,
  savingsRate
} from "@/utils/dashboard";

const ERROR_MESSAGE = "No se pudieron cargar todos los datos del resumen.";

function amountOf(value: { amount?: number } | undefined): number {
  return Number(value?.amount ?? 0);
}

export function useDashboard() {
  const loading = ref(false);
  const error = ref<string | null>(null);

  const cardData = ref<ICard[]>([]);
  const topDataExpense = ref<TopFive[]>([]);
  const topDataIncome = ref<TopFive[]>([]);
  const totalIncome = ref(0);
  const totalExpense = ref(0);

  const monthlyRaw = ref<IByMonth[]>([]);
  const categoryRaw = ref<IDashboardCategory[]>([]);
  const pace = ref<IBudgetPace | null>(null);

  const filterDashboard: Ref<IDashboardFilter> = ref({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1
  });

  const monthlyTrend = computed(() => monthlySeries(monthlyRaw.value, filterDashboard.value.year));
  const pareto = computed<ParetoResult>(() => buildPareto(categoryRaw.value));

  function cardsFrom(current: IDashboardKpi, previous: IDashboardKpi | null): ICard[] {
    const income = amountOf(current.total_income);
    const expense = amountOf(current.total_expense);
    const balance = amountOf(current.balance);

    totalIncome.value = income;
    totalExpense.value = expense;

    const previousIncome = previous ? amountOf(previous.total_income) : null;
    const previousExpense = previous ? amountOf(previous.total_expense) : null;
    const previousBalance = previous ? amountOf(previous.balance) : null;

    const rate = savingsRate(income, expense);
    const previousRate = previous ? savingsRate(previousIncome ?? 0, previousExpense ?? 0) : null;

    return [
      {
        title: "Ingresos",
        amount: income,
        type: "income",
        unit: "currency",
        delta: percentChange(income, previousIncome),
        deltaUnit: "percent",
        deltaGoodWhen: "up"
      },
      {
        title: "Gastos",
        amount: expense,
        type: "expense",
        unit: "currency",
        delta: percentChange(expense, previousExpense),
        deltaUnit: "percent",
        deltaGoodWhen: "down"
      },
      {
        title: "Balance",
        amount: balance,
        type: "balance",
        unit: "currency",
        delta: percentChange(balance, previousBalance),
        deltaUnit: "percent",
        deltaGoodWhen: "up"
      },
      {
        title: "Tasa de ahorro",
        amount: rate,
        type: "savings",
        unit: "percent",
        delta: previousRate === null ? null : rate - previousRate,
        deltaUnit: "points",
        deltaGoodWhen: "up"
      }
    ];
  }

  const getKpiData = async () => {
    const period = previousPeriod(filterDashboard.value);

    const [currentResponse, previousResponse] = await Promise.all([
      DashboardRepository.getKpiData(filterDashboard.value),
      // A missing comparison is downgraded, not fatal: the current period
      // still renders, only the deltas go away.
      period ? DashboardRepository.getKpiData(period).catch(() => null) : Promise.resolve(null)
    ]);

    const candidate = previousResponse?.data as IDashboardKpi | null | undefined;
    // An empty period decodes to `{}` or `[]`; both mean "nothing to compare
    // against", not "everything was zero".
    const previous = candidate && Object.keys(candidate).length > 0 ? candidate : null;

    cardData.value = cardsFrom(currentResponse.data as IDashboardKpi, previous);
  };

  const getTopData = async () => {
    const { data } = await DashboardRepository.getTopData(filterDashboard.value);
    topDataExpense.value = data.top_five_expenses ?? [];
    topDataIncome.value = data.top_five_incomes ?? [];
  };

  const getMonthlyData = async () => {
    const { data } = await DashboardRepository.getMonthlyData(filterDashboard.value);
    monthlyRaw.value = data;
  };

  const getTransactionByCategory = async () => {
    const { data } = await DashboardRepository.getTransactionByCategory(filterDashboard.value);
    categoryRaw.value = data;
  };

  const getPaceData = async () => {
    const { year, month } = filterDashboard.value;

    // "Todos los meses" has no month to pace against; the panel explains it
    // instead of asking the API for a figure that cannot exist.
    if (year === null || month === null) {
      pace.value = null;
      return;
    }

    const { data } = await DashboardRepository.getPaceData({ year, month });
    pace.value = data as IBudgetPace | null;
  };

  const fetchAllDashboardData = async () => {
    loading.value = true;
    error.value = null;

    const results = await Promise.allSettled([
      getKpiData(),
      getTopData(),
      getMonthlyData(),
      getTransactionByCategory(),
      getPaceData()
    ]);

    if (results.some((result) => result.status === "rejected")) {
      error.value = ERROR_MESSAGE;
    }

    loading.value = false;
  };

  watch(filterDashboard, fetchAllDashboardData, { deep: true, immediate: true });

  return {
    filterDashboard,
    loading,
    error,
    cardData,
    topDataExpense,
    topDataIncome,
    totalIncome,
    totalExpense,
    monthlyTrend,
    pareto,
    pace
  };
}
