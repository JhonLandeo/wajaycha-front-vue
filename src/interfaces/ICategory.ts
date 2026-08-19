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
    pareto_classification_id: number | null;
    type: 'income' | 'expense';
}

export interface ICategoryStore {
    name: string;
    monthly_budget: number;
    /**
     * Opcional a proposito: la API lo valida con `sometimes`, asi que omitirlo en
     * un update deja el periodo guardado como esta. La edicion inline de
     * `ParetoCard` no tiene ese campo y depende de eso — mandarlo obligatorio la
     * forzaria a inventar un `monthly` que pisaria cada sobre anual.
     */
    budget_period?: BudgetPeriod;
    pareto_classification_id: number | null;
    type: string;
}
