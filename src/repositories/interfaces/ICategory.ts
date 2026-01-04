export interface ICategoryStore {
    name: string;
    updated_at?: Date;
    created_at?: Date;
    id?: number;
    pareto_classification_id: number,
    monthly_budget: number;
    type: 'income' | 'expense';
}