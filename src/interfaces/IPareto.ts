export interface IParetoCategory {
    id: number;
    name: string;
    monthly_budget: number;
    spent: number;
    percentage_spent: number;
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
    showAllCategories?: boolean;
}

export interface IParetoClassification {
    id: number;
    name: string;
    created_at: string;
    updated_at: string;
}

export interface IParetoClassificationContext {
    per_page: number;
    page: number;
    month?: number | null;
    year?: number | null;
}

export interface IParetoClassificationStore {
    name: string;
    percentage: number;
    updated_at?: Date;
    created_at?: Date;
    id?: number;
}
