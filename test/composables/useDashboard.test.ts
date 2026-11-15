import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { nextTick } from 'vue';
import { flushPromises } from '@vue/test-utils';
import { withSetup } from '../helpers/withSetup';
import DashboardRepository from '@/repositories/DashboardRepository';
import { useDashboard } from '@/composables/useDashboard';

vi.mock('@/repositories/DashboardRepository', () => ({
  default: {
    getKpiData: vi.fn(),
    getTopData: vi.fn(),
    getMonthlyData: vi.fn(),
    getTransactionByCategory: vi.fn(),
    getPaceData: vi.fn()
  }
}));

const kpiMock = DashboardRepository.getKpiData as Mock;
const topMock = DashboardRepository.getTopData as Mock;
const monthlyMock = DashboardRepository.getMonthlyData as Mock;
const byCategoryMock = DashboardRepository.getTransactionByCategory as Mock;
const paceMock = DashboardRepository.getPaceData as Mock;

const pacePayload = {
  year: 2026,
  month: 3,
  days_in_month: 31,
  days_elapsed: 10,
  is_current_month: true,
  is_complete_month: false,
  category_count: 2,
  monthly_budget: 1000,
  spent: 200,
  remaining: 800,
  percentage_used: 20,
  pace_budget_to_date: 322.58,
  projected: 620,
  status: 'on_track' as const,
  daily: [{ day: 1, amount: 200, cumulative: 200 }]
};

const kpiPayload = {
  total_income: { amount: 1000, title: 'Total de ingresos', type: 'income' },
  total_expense: { amount: 400, title: 'Total de gastos', type: 'expense' },
  balance: { amount: 600, title: 'Balance' }
};

describe('useDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    kpiMock.mockResolvedValue({ data: kpiPayload });
    topMock.mockResolvedValue({ data: { top_five_expenses: [], top_five_incomes: [] } });
    monthlyMock.mockResolvedValue({ data: [] });
    byCategoryMock.mockResolvedValue({ data: [] });
    paceMock.mockResolvedValue({ data: pacePayload });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads every panel as soon as it is set up', async () => {
    withSetup(() => useDashboard());
    await flushPromises();

    expect(topMock).toHaveBeenCalledTimes(1);
    expect(monthlyMock).toHaveBeenCalledTimes(1);
    expect(byCategoryMock).toHaveBeenCalledTimes(1);
    expect(paceMock).toHaveBeenCalledTimes(1);
  });

  it('exposes the budget pace for the selected month', async () => {
    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.pace.value).toEqual(pacePayload);
    expect(paceMock).toHaveBeenCalledWith({
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1
    });
  });

  it('does not ask for a pace when no month is selected', async () => {
    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();
    paceMock.mockClear();

    dashboard.filterDashboard.value.month = null;
    await nextTick();
    await flushPromises();

    expect(paceMock).not.toHaveBeenCalled();
    expect(dashboard.pace.value).toBeNull();
  });

  it('asks for the current period and the one right before it', async () => {
    withSetup(() => useDashboard());
    await flushPromises();

    const year = new Date().getFullYear();
    const month = new Date().getMonth() + 1;
    const previous = month === 1
      ? { year: year - 1, month: 12 }
      : { year, month: month - 1 };

    expect(kpiMock).toHaveBeenNthCalledWith(1, { year, month });
    expect(kpiMock).toHaveBeenNthCalledWith(2, previous);
  });

  it('does not ask for a comparison when there is no year to compare', async () => {
    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();
    kpiMock.mockClear();

    dashboard.filterDashboard.value.year = null;
    await nextTick();
    await flushPromises();

    expect(kpiMock).toHaveBeenCalledTimes(1);
  });

  it('curates the four KPI cards and computes the savings rate', async () => {
    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.cardData.value.map((card) => card.title)).toEqual([
      'Ingresos', 'Gastos', 'Balance', 'Tasa de ahorro'
    ]);

    const savings = dashboard.cardData.value.find((card) => card.type === 'savings');
    expect(savings?.amount).toBeCloseTo(60);
    expect(savings?.unit).toBe('percent');
  });

  it('shows how each KPI moved against the previous period', async () => {
    kpiMock
      .mockResolvedValueOnce({ data: kpiPayload })
      .mockResolvedValueOnce({
        data: {
          total_income: { amount: 800 },
          total_expense: { amount: 500 },
          balance: { amount: 300 }
        }
      });

    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    const [income, expense, balance, savings] = dashboard.cardData.value;
    expect(income.delta).toBeCloseTo(25);
    expect(expense.delta).toBeCloseTo(-20);
    expect(balance.delta).toBeCloseTo(100);
    expect(savings.delta).toBeCloseTo(22.5);
    expect(savings.deltaUnit).toBe('points');
  });

  it('omits deltas instead of inventing them when the previous period is empty', async () => {
    kpiMock
      .mockResolvedValueOnce({ data: kpiPayload })
      .mockResolvedValueOnce({ data: {} });

    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.cardData.value.every((card) => card.delta === null)).toBe(true);
  });

  it('keeps the current KPI cards when only the comparison period fails', async () => {
    kpiMock
      .mockResolvedValueOnce({ data: kpiPayload })
      .mockRejectedValueOnce(new Error('comparison down'));

    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.cardData.value).toHaveLength(4);
    expect(dashboard.cardData.value.every((card) => card.delta === null)).toBe(true);
  });

  it('splits the top-five payload into expenses and incomes', async () => {
    const expenses = [{ name: 'Mercado', value: 300 }];
    const incomes = [{ name: 'Sueldo', value: 5000 }];
    topMock.mockResolvedValue({ data: { top_five_expenses: expenses, top_five_incomes: incomes } });

    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.topDataExpense.value).toEqual(expenses);
    expect(dashboard.topDataIncome.value).toEqual(incomes);
  });

  it('exposes the period totals the movement list needs to show shares', async () => {
    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.totalIncome.value).toBe(1000);
    expect(dashboard.totalExpense.value).toBe(400);
  });

  it('turns the category rows into a Pareto result', async () => {
    byCategoryMock.mockResolvedValue({
      data: [
        { name: 'Comida', quantity: 4, total: '600' },
        { name: 'Transporte', quantity: 2, total: '300' },
        { name: 'Ocio', quantity: 1, total: '100' }
      ]
    });

    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.pareto.value.total).toBe(1000);
    expect(dashboard.pareto.value.categoriesFor80).toBe(2);
    expect(dashboard.pareto.value.points[2].cumulative).toBeCloseTo(100);
  });

  it('reports an error but keeps the panels that did load', async () => {
    kpiMock.mockRejectedValue(new Error('502'));

    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.cardData.value).toEqual([]);
    expect(dashboard.error.value).not.toBeNull();
    expect(dashboard.loading.value).toBe(false);
    expect(byCategoryMock).toHaveBeenCalledTimes(1);
  });

  it('reloads every panel when the period filter changes', async () => {
    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();
    vi.clearAllMocks();

    dashboard.filterDashboard.value.month = 1;
    await nextTick();
    await flushPromises();

    expect(kpiMock).toHaveBeenCalledWith({ year: new Date().getFullYear(), month: 1 });
    expect(topMock).toHaveBeenCalledTimes(1);
    expect(monthlyMock).toHaveBeenCalledTimes(1);
    expect(byCategoryMock).toHaveBeenCalledTimes(1);
  });
});
