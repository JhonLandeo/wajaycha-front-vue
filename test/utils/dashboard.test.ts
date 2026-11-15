import { describe, it, expect } from 'vitest';
import {
  buildPareto,
  cumulativeBalance,
  monthlySeries,
  percentChange,
  previousPeriod,
  savingsRate
} from '@/utils/dashboard';

describe('previousPeriod', () => {
  it('walks back one month', () => {
    expect(previousPeriod({ year: 2026, month: 8 })).toEqual({ year: 2026, month: 7 });
  });

  it('wraps January to December of the previous year', () => {
    expect(previousPeriod({ year: 2026, month: 1 })).toEqual({ year: 2025, month: 12 });
  });

  it('compares whole years when no month is selected', () => {
    expect(previousPeriod({ year: 2026, month: null })).toEqual({ year: 2025, month: null });
  });

  it('has nothing to compare against without a year', () => {
    expect(previousPeriod({ year: null, month: 8 })).toBeNull();
  });
});

describe('percentChange', () => {
  it('expresses the change over the previous value', () => {
    expect(percentChange(120, 100)).toBeCloseTo(20);
    expect(percentChange(80, 100)).toBeCloseTo(-20);
  });

  it('refuses to divide by zero', () => {
    expect(percentChange(120, 0)).toBeNull();
    expect(percentChange(120, null)).toBeNull();
  });
});

describe('savingsRate', () => {
  it('is the share of income that was not spent', () => {
    expect(savingsRate(1000, 400)).toBeCloseTo(60);
  });

  it('is zero when there was no income', () => {
    expect(savingsRate(0, 400)).toBe(0);
  });
});

describe('monthlySeries', () => {
  it('fills months without rows with zeroes and keeps the axis continuous', () => {
    const series = monthlySeries([
      { month: 1, name_month: 'Enero', sum_monthly_income: 100, sum_monthly_expense: 50 },
      { month: 3, name_month: 'Marzo', sum_monthly_income: 200, sum_monthly_expense: 80 }
    ], 2020);

    expect(series).toHaveLength(12);
    expect(series[0]).toMatchObject({ month: 1, income: 100, expense: 50 });
    expect(series[1]).toMatchObject({ month: 2, income: 0, expense: 0 });
    expect(series[2]).toMatchObject({ month: 3, income: 200, expense: 80 });
  });

  it('stops at the current month for the current year so the future is not drawn as zero', () => {
    const year = new Date().getFullYear();
    const series = monthlySeries([], year);

    expect(series).toHaveLength(new Date().getMonth() + 1);
  });
});

describe('cumulativeBalance', () => {
  it('adds what comes in minus what goes out, month by month', () => {
    expect(cumulativeBalance([
      { month: 1, name: 'Enero', income: 1000, expense: 400 },
      { month: 2, name: 'Febrero', income: 1000, expense: 1200 },
      { month: 3, name: 'Marzo', income: 500, expense: 0 }
    ])).toEqual([600, 400, 900]);
  });

  it('returns an empty series for an empty year', () => {
    expect(cumulativeBalance([])).toEqual([]);
  });

  it('rounds to cents instead of leaking floating point noise', () => {
    expect(cumulativeBalance([
      { month: 1, name: 'Enero', income: 0.1, expense: 0.2 },
      { month: 2, name: 'Febrero', income: 0.2, expense: 0 }
    ])).toEqual([-0.1, 0.1]);
  });
});

describe('buildPareto', () => {
  const rows = [
    { name: 'Comida', quantity: 4, total: '600' },
    { name: 'Transporte', quantity: 2, total: '300' },
    { name: 'Ocio', quantity: 1, total: '100' }
  ];

  it('sorts by spend and accumulates the share', () => {
    const result = buildPareto(rows);

    expect(result.points.map((point) => point.name)).toEqual(['Comida', 'Transporte', 'Ocio']);
    expect(result.total).toBe(1000);
    expect(result.points[0].cumulative).toBeCloseTo(60);
    expect(result.points[2].cumulative).toBeCloseTo(100);
  });

  it('counts how many categories it takes to reach 80%', () => {
    expect(buildPareto(rows).categoriesFor80).toBe(2);
  });

  it('folds everything past the visible slots into a single Otras bar', () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      name: `Cat ${index + 1}`,
      quantity: 1,
      total: String(100 - index * 5)
    }));

    const result = buildPareto(many, 3);

    expect(result.points).toHaveLength(4);
    expect(result.points[3].name).toBe('Otras');
    expect(result.points[3].cumulative).toBeCloseTo(100);
  });

  it('ignores categories without spend', () => {
    const result = buildPareto([
      { name: 'Con gasto', quantity: 1, total: '50' },
      { name: 'Sin gasto', quantity: 1, total: '0' }
    ]);

    expect(result.points).toHaveLength(1);
  });

  it('survives an empty period', () => {
    const result = buildPareto([]);

    expect(result.total).toBe(0);
    expect(result.categoriesFor80).toBe(0);
    expect(result.points).toEqual([]);
  });
});
