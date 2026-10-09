import type {
  ICoveredLine,
  ILinePrice,
  IPlanEstimate,
  IPlanLine,
  IWeeklyPlan
} from '@/interfaces/IShopping';

/** Builders shaped like the API answers, so a test only states what it cares about. */

export const freshPrice = (over: Partial<ILinePrice> = {}): ILinePrice => ({
  state: 'fresh',
  unit_price: 8.9,
  estimated_cost: 13.35,
  basis: 'measured',
  source: 'plazavea',
  source_label: 'Plaza Vea',
  period_start: '2026-10-05',
  period_end: '2026-10-05',
  attribution: 'Precio online de Plaza Vea al 05/10',
  alternatives: [],
  ...over
});

export const unknownPrice = (): ILinePrice => ({
  state: 'unknown',
  unit_price: null,
  estimated_cost: null,
  basis: null,
  source: null,
  source_label: null,
  period_start: null,
  period_end: null,
  attribution: null,
  alternatives: []
});

export const planLine = (over: Partial<IPlanLine> = {}): IPlanLine => ({
  product_id: 1,
  product_name: 'Pollo',
  unit: 'kg',
  needed_quantity: 1.5,
  available_quantity: 0,
  expired_quantity: 0,
  unmatched_unit_quantity: 0,
  to_buy_quantity: 1.5,
  has_unit_mismatch: false,
  soonest_expiry_on: null,
  price: freshPrice(),
  wholesale_trend: null,
  ...over
});

export const coveredLine = (over: Partial<ICoveredLine> = {}): ICoveredLine => ({
  product_id: 9,
  product_name: 'Arroz',
  unit: 'kg',
  needed_quantity: 1,
  available_quantity: 2.5,
  ...over
});

export const estimate = (over: Partial<IPlanEstimate> = {}): IPlanEstimate => ({
  total: 20,
  priced_lines: 3,
  unpriced_lines: 0,
  is_partial: false,
  ceiling_comparison: null,
  ...over
});

export const weeklyPlan = (over: Partial<IWeeklyPlan> = {}): IWeeklyPlan => ({
  week: { starts_on: '2026-10-05', ends_on: '2026-10-11' },
  lines: [planLine()],
  covered: [],
  ceiling_state: 'unlinked',
  ceiling_resolution: 'name_not_found',
  ceiling: null,
  estimate: estimate({ total: 13.35, priced_lines: 1 }),
  ...over
});
