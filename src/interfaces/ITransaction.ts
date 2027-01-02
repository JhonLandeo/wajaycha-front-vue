import type { ICategory } from "@/interfaces/ICategory";

export interface IYapeTransaction {
  amount: number;
  message: string | null;
  date_operation: Date | string;
  type_transaction: string;
  is_manual: boolean;
  detail_name?: string;
}

export interface ITransactionSplit {
  id?: number;
  category_id: number;
  amount: number | string;
  category?: ICategory;
}

export interface ITransaction {
  id: number;
  detail_name: string;
  amount: number;
  /**
   * Parte del movimiento asignada a la categoría consultada. Solo viene cuando
   * el listado se filtra por categoría; en el listado general es `null` y el
   * monto relevante es `amount`. En un movimiento repartido, `amount` sigue
   * siendo el ticket completo y este campo es la porción de la categoría.
   */
  allocated_amount?: number | null;
  /**
   * El listado lo calcula para distinguir "repartido" de "sin categoría":
   * una transacción repartida tiene `category_id` nulo, pero no está sin
   * categorizar. El detalle trae `splits`.
   */
  has_splits?: boolean;
  splits?: ITransactionSplit[];
  date_operation: string;
  type_transaction: string;
  is_manual: boolean;
  category_id: number | null;
  category: ICategory | { id: null };
  source_type: string;
  frequency: number;
  frequency_general?: string;
  /**
   * El listado lo calcula para identificar un movimiento frecuente: su comercio
   * (`detail`) ya tiene una regla aprendida en `categorization_rules`. No es una
   * columna; nace de la misma decisión que hoy escribe `setRule`.
   */
  has_rule?: boolean;
  /** Categoría a la que apunta la regla de `categorization_rules`. */
  rule_category_id?: number | null;
  rule_category_name?: string | null;
  suggest_name?: string;
  message?: string;
  name?: string;
  detail_id?: number | null;
  detail?: Record<string, unknown>;
  tags?: { tag: string }[];
  yape_trans?: IYapeTransaction[];
}

export interface ITransactionFilters {
  per_page: number;
  page: number;
  year?: number | null;
  month?: number | null;
  type?: string | number | null;
  amount?: string | number | null;
  search?: string | null;
  category?: string | number | null;
  recurring?: boolean;
  weekend?: boolean;
  workday?: boolean;
}

export interface ITransactionUpdateDTO {
  category_id?: number | null;
  name?: string;
  transaction_id?: number;
  source_type?: string;
  month?: number;
  year?: number;
  reason?: string;
  tag_id?: number | null;
  is_frequent?: boolean;
  amount?: number | null;
  date_operation?: string;
  type_transaction?: string;
  detail_id?: number | null;
  detail_description?: string | null;
}

/**
 * Lo que la vista de movimientos junta antes de abrir la hoja de categoria.
 *
 * Vive aca y no dentro del `.vue` porque lo comparten el composable —que es
 * quien lo arma— y el componente que lo recibe. Declarado en uno de los dos, el
 * otro no tenia como nombrarlo y quedaba en `any`.
 */
export interface IUpdateCategoryPayload {
  category_id: number;
  category_name?: string | null;
  name: string;
  transaction_id: number;
  source_type: string;
  amount: number;
  type_transaction: string;
  date_operation: string;
}

export interface IPaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export type IFilterDashboard = {
  filterDate: { year: number; month: number | null; };
  type: number | null;
  amount: string | number | null;
  search: string | null;
  category: string | number | null;
  recurring: boolean;
  weekend: boolean;
  workday: boolean;
}
