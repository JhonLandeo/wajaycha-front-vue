export interface IByMonth {
    count_monthly_income?:  number;
    count_monthly_expense?: number;
    sum_monthly_income?:  number;
    sum_monthly_expense?: number;
    month:               number;
    name_month:          string;
}

/** The raw aggregate the API returns for one KPI. */
export interface IKpiValue {
    amount: number;
    title?: string;
    type?: string;
}

/**
 * `get_kpi_data` answers with an object keyed by metric. Only the three totals
 * the dashboard actually renders are named here; the daily averages are
 * deliberately left out.
 */
export interface IDashboardKpi {
    total_income?: IKpiValue;
    total_expense?: IKpiValue;
    balance?: IKpiValue;
}

/**
 * A KPI ready to render. `delta` is a percent change against the previous
 * period for money, or a difference in percentage points for rates.
 */
export interface ICard {
    title: string;
    amount: number;
    type: string;
    unit?: "currency" | "percent";
    delta?: number | null;
    deltaUnit?: "percent" | "points";
    deltaGoodWhen?: "up" | "down";
}

export interface IDashboardCategory {
    name:     string;
    quantity: number;
    total:    string;
}

/** One month of the year trend, always present even when it has no rows. */
export interface IMonthlyPoint {
    month: number;
    name:  string;
    income:  number;
    expense: number;
}

/** One bar of the category Pareto, with its running share of the total. */
export interface ParetoPoint {
    name:       string;
    total:      number;
    quantity:   number;
    share:      number;
    cumulative: number;
}

export interface ParetoResult {
    points:          ParetoPoint[];
    total:           number;
    categoriesFor80: number;
    categoryCount:   number;
}

export type BudgetPaceStatus = "no_budget" | "no_data" | "over" | "watch" | "on_track";

export interface IDailyPacePoint {
    day:        number;
    amount:     number;
    cumulative: number;
}

/** Month-to-date spending against the budgets that can be paced (monthly only). */
export interface IBudgetPace {
    year:                number;
    month:               number;
    days_in_month:       number;
    days_elapsed:        number;
    is_current_month:    boolean;
    is_complete_month:   boolean;
    category_count:      number;
    monthly_budget:      number;
    spent:               number;
    remaining:           number;
    percentage_used:     number;
    pace_budget_to_date: number;
    projected:           number | null;
    status:              BudgetPaceStatus;
    daily:               IDailyPacePoint[];
}

export interface IOptionsYears {
    id: number | null,
    name: number | string
}

export interface IOptionsMonths {
    id: number | null,
    name: string
}

export interface ITopTransactionInterface {
    top_five_expenses: TopFive[];
    top_five_incomes:  TopFive[];
}

export interface TopFive {
    value: number;
    name:  string;
}

export interface IDashboardFilter {
    year: number | null;
    month: number | null;
}
