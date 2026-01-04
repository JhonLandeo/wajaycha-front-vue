export interface ICategory {
    id: number;
    name: string;
    monthly_budget: number;
    pareto_classification_id: number;
    type: 'income' | 'expense';
}