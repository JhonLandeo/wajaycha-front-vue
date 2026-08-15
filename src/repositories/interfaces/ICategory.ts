import type { BudgetPeriod } from '@/interfaces/ICategory';

export interface ICategoryStore {
    name: string;
    updated_at?: Date;
    created_at?: Date;
    id?: number;
    pareto_classification_id: number,
    monthly_budget: number;
    budget_period: BudgetPeriod;
    type: 'income' | 'expense';
}
