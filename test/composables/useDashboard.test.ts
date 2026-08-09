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
    getWeeklyData: vi.fn(),
    getMonthlyData: vi.fn(),
    getTransactionByCategory: vi.fn()
  }
}));

const kpiMock = DashboardRepository.getKpiData as Mock;
const topMock = DashboardRepository.getTopData as Mock;
const weeklyMock = DashboardRepository.getWeeklyData as Mock;
const monthlyMock = DashboardRepository.getMonthlyData as Mock;
const byCategoryMock = DashboardRepository.getTransactionByCategory as Mock;

describe('useDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    kpiMock.mockResolvedValue({ data: [{ title: 'Gasto', value: 100 }] });
    topMock.mockResolvedValue({ data: { top_five_expenses: [], top_five_incomes: [] } });
    weeklyMock.mockResolvedValue({ data: [] });
    monthlyMock.mockResolvedValue({ data: [] });
    byCategoryMock.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads every panel as soon as it is set up', async () => {
    withSetup(() => useDashboard());
    await flushPromises();

    expect(kpiMock).toHaveBeenCalledTimes(1);
    expect(topMock).toHaveBeenCalledTimes(1);
    expect(weeklyMock).toHaveBeenCalledTimes(1);
    expect(monthlyMock).toHaveBeenCalledTimes(1);
    expect(byCategoryMock).toHaveBeenCalledTimes(1);
  });

  it('defaults the filter to the current month in one-based form', async () => {
    withSetup(() => useDashboard());
    await flushPromises();

    expect(kpiMock).toHaveBeenCalledWith({
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1
    });
  });

  it('splits the top-five payload into expenses and incomes', async () => {
    const expenses = [{ name: 'Mercado', total: 300 }];
    const incomes = [{ name: 'Sueldo', total: 5000 }];
    topMock.mockResolvedValue({ data: { top_five_expenses: expenses, top_five_incomes: incomes } });

    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.topDataExpense.value).toEqual(expenses);
    expect(dashboard.topDataIncome.value).toEqual(incomes);
  });

  it('still renders the remaining panels when one endpoint is down', async () => {
    kpiMock.mockRejectedValue(new Error('502'));

    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();

    expect(dashboard.cardData.value).toEqual([]);
    expect(dashboard.topDataExpense.value).toEqual([]);
    expect(byCategoryMock).toHaveBeenCalledTimes(1);
  });

  it('refetches only the monthly chart when its toggle flips', async () => {
    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();
    vi.clearAllMocks();

    dashboard.isChecked.value = true;
    await nextTick();
    await flushPromises();

    expect(monthlyMock).toHaveBeenCalledTimes(1);
    expect(monthlyMock).toHaveBeenCalledWith(expect.objectContaining({ isChecked: true }));
    expect(weeklyMock).not.toHaveBeenCalled();
    expect(kpiMock).not.toHaveBeenCalled();
  });

  it('refetches only the weekly chart when its toggle flips', async () => {
    const [dashboard] = withSetup(() => useDashboard());
    await flushPromises();
    vi.clearAllMocks();

    dashboard.isCheckedWeekly.value = true;
    await nextTick();
    await flushPromises();

    expect(weeklyMock).toHaveBeenCalledTimes(1);
    expect(weeklyMock).toHaveBeenCalledWith(expect.objectContaining({ isChecked: true }));
    expect(monthlyMock).not.toHaveBeenCalled();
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
    expect(weeklyMock).toHaveBeenCalledTimes(1);
    expect(monthlyMock).toHaveBeenCalledTimes(1);
    expect(byCategoryMock).toHaveBeenCalledTimes(1);
  });
});
