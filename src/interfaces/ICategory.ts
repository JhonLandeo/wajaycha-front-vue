/**
 * La unidad natural del presupuesto de una categoria.
 *
 * `monthly` es un ritmo: se gasta continuo y el mes es su unidad. `yearly` es un
 * sobre anual que se consume a saltos — salud, seguros, matriculas — y para el
 * que proyectar el cierre del mes no significa nada.
 *
 * El monto vive en `monthly_budget` en ambos casos; el nombre de esa propiedad
 * viene de la columna y quedo corto cuando el periodo dejo de ser siempre
 * mensual. Este campo es el que dice como leerla.
 */
export type BudgetPeriod = 'monthly' | 'yearly';

export interface ICategory {
    id: number;
    name: string;
    monthly_budget: number;
    budget_period: BudgetPeriod;
    pareto_classification_id: number;
    type: 'income' | 'expense';
}

export interface ICategoryStore {
    name: string;
    monthly_budget: number;
    budget_period: BudgetPeriod;
    pareto_classification_id: number | null;
    type: string;
}
