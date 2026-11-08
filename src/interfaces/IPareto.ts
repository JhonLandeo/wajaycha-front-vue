import type { BudgetPeriod } from '@/interfaces/ICategory';

export interface IParetoCategory {
    id: number;
    name: string;
    /**
     * El monto tal como esta guardado, sin escalar. Con `budget_period` en
     * 'yearly' es anual, no mensual — la columna quedo con el nombre corto.
     *
     * La edicion inline de `ParetoCard` siembra su input desde aca y lo reescribe
     * tal cual contra `PUT /api/categories/{id}`, asi que este campo NO puede
     * llevar ningun ajuste de ventana. Para mostrar o comparar, usar
     * `budget_in_window`.
     */
    monthly_budget: number;
    budget_period: BudgetPeriod;
    /**
     * El presupuesto ya expresado en la ventana que el usuario filtro: el mensual
     * multiplicado por los meses del rango, el anual sin tocar porque el sobre ya
     * cubre el año. Es la unica cifra comparable contra `spent`.
     */
    budget_in_window: number;
    spent: number;
    type: string;
}

export interface IPareto {
    id: number;
    name: string;
    percentage: number;
    /**
     * Solo las categorias de ritmo mensual. Los sobres anuales quedan fuera de esta
     * cifra y de `spent` a proposito: comparar un mes de gasto contra un monto anual
     * —o contra un doceavo— es la pregunta que `BudgetPeriod` documenta como sin
     * sentido. Viajan igual dentro de `categories`, con su propio consumo del año.
     */
    monthly_budget: number;
    spent: number;
    available_budget: number;
    percentage_spent: number;
    categories: IParetoCategory[];
    /**
     * El reparto real entre bandas, y aca los sobres SI cuentan, pesados a un
     * doceavo. Es una pregunta de distribucion, no de ritmo: S/ 1200 al año son
     * S/ 100 al mes de tu asignacion, y sin eso la comparacion contra la meta
     * 50/30/20 no compara lo mismo de los dos lados.
     */
    actual_percentage: number;
    /**
     * El ingreso que el usuario declaro para la ventana. NULL cuando no definio
     * fuentes o cuando miro "todo el historico" sin un ano de referencia.
     */
    planned_income: number | null;
    /**
     * La suma de presupuestos de todas las categorias del usuario en la ventana,
     * con los sobres anuales pesados a un doceavo. Es el numerador de
     * "Configurado %" y el asignado contra el ingreso planificado.
     */
    total_budgeted: number;
    /** Lo que efectivamente entro como ingreso en la ventana. */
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
