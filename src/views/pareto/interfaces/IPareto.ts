export interface IPareto {
    id: number;
    name: string;
    percentage: number;
    monthly_budget: number;
    spent: number;
    available_budget: number;
    percentage_spent: number;
    category_names: string[];
    total_income: number;
    total_expense: number;
    showAllCategories: boolean;
}