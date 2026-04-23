export interface ICategory {
    id: number;
    name: string;
    monthly_budget: number;
    pareto_classification_id: number;
    type: 'income' | 'expense';
}

export interface ICategoryStore {
    name: string;
    monthly_budget: number;
    pareto_classification_id: number | null;
    type: string;
}