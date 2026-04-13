export interface IParetoCategory {
    id: number;
    name: string;
    monthly_budget: number;
    spent: number;
    type: string;
}

export interface IPareto {
    id: number;
    name: string;
    percentage: number;
    monthly_budget: number;
    spent: number;
    available_budget: number;
    percentage_spent: number;
    categories: IParetoCategory[];
    actual_percentage: number;
    total_income: number;
    total_expense: number;
    showAllCategories: boolean;
}