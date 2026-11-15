import type {
  IByMonth,
  IDashboardCategory,
  IDashboardFilter,
  IMonthlyPoint,
  ParetoPoint,
  ParetoResult
} from "@/interfaces/IDashboard";

const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
] as const;

/**
 * The dashboard compares a period against the one immediately before it. When
 * no month is selected the period is a whole year, so the previous one is the
 * year before. Without a year there is nothing honest to compare against.
 */
export function previousPeriod(filter: IDashboardFilter): IDashboardFilter | null {
  if (filter.year === null) return null;

  if (filter.month === null) {
    return { year: filter.year - 1, month: null };
  }

  if (filter.month === 1) {
    return { year: filter.year - 1, month: 12 };
  }

  return { year: filter.year, month: filter.month - 1 };
}

/**
 * Percent change against the previous value. Returns `null` when there is no
 * base to divide by — showing "+100%" out of nothing would be a lie.
 */
export function percentChange(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return null;

  return ((current - previous) / previous) * 100;
}

/** Share of income that was not spent, as a percentage of income. */
export function savingsRate(income: number, expense: number): number {
  if (income <= 0) return 0;

  return ((income - expense) / income) * 100;
}

/**
 * The monthly endpoint only returns months that have rows. The chart needs a
 * continuous axis, so the gaps become zeroes. For the current year the series
 * stops at today's month: filling the future with zeroes would draw a cliff
 * that looks like spending collapsed.
 */
export function monthlySeries(rows: IByMonth[], year: number | null): IMonthlyPoint[] {
  const byMonth = new Map<number, IByMonth>();
  for (const row of rows) {
    byMonth.set(Number(row.month), row);
  }

  const now = new Date();
  const isCurrentYear = year === now.getFullYear();
  const lastMonth = isCurrentYear ? now.getMonth() + 1 : 12;

  return Array.from({ length: lastMonth }, (_, index) => {
    const month = index + 1;
    const row = byMonth.get(month);

    return {
      month,
      name: MONTH_NAMES[index],
      income: Number(row?.sum_monthly_income ?? 0),
      expense: Number(row?.sum_monthly_expense ?? 0)
    };
  });
}

/**
 * Running balance month by month: what has been saved (or borrowed) so far
 * this year. The monthly series already carries income and expense separately;
 * this is the one figure that answers "am I actually saving?".
 */
export function cumulativeBalance(points: IMonthlyPoint[]): number[] {
  let running = 0;

  return points.map((point) => {
    running += point.income - point.expense;

    return Number(running.toFixed(2));
  });
}

/**
 * Classic Pareto: categories sorted by spend, with the running share so the
 * "few that cause most of it" is visible instead of implied. Beyond `maxSlots`
 * the tail is folded into a single "Otras" bar — a curve with forty categories
 * is unreadable, and the cumulative line still reaches 100%.
 */
export function buildPareto(data: IDashboardCategory[], maxSlots = 7): ParetoResult {
  const sorted = data
    .map((item) => ({
      name: item.name,
      total: Number(item.total),
      quantity: Number(item.quantity)
    }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  const total = sorted.reduce((sum, item) => sum + item.total, 0);
  const categoryCount = sorted.length;

  let categoriesFor80 = 0;
  let running = 0;
  for (const item of sorted) {
    running += item.total;
    categoriesFor80 += 1;
    if (running / total >= 0.8) break;
  }

  const head = sorted.slice(0, maxSlots);
  const tail = sorted.slice(maxSlots);

  if (tail.length > 0) {
    head.push({
      name: "Otras",
      total: tail.reduce((sum, item) => sum + item.total, 0),
      quantity: tail.reduce((sum, item) => sum + item.quantity, 0)
    });
  }

  let cumulative = 0;
  const points: ParetoPoint[] = head.map((item) => {
    cumulative += item.total;

    return {
      name: item.name,
      total: item.total,
      quantity: item.quantity,
      share: (item.total / total) * 100,
      cumulative: (cumulative / total) * 100
    };
  });

  return { points, total, categoriesFor80, categoryCount };
}
