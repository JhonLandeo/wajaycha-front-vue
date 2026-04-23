export interface IByMonth {
    count_monthly_income:  string;
    count_monthly_expense: string;
    sum_monthly_income:  string;
    sum_monthly_expense: string;
    month:               number;
    name_month:          string;
}

export interface IByWeek {
    count_weekly_income:  string;
    count_weekly_expense: string;
    sum_weekly_income:  string;
    sum_weekly_expense: string;
    month:               number;
    name_day:          string;
}

export interface ICard {
    title: string;
    amount: number;
    type: string;
}

export interface IDashboardCategory {
    name:     string;
    quantity: number;
    total:    string;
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
    year: number;
    month?: number;
    isChecked?: boolean;
}
