import type { APIRequestContext } from '@playwright/test';
import { API_URL, authHeaders, readJson } from './backend';

interface Envelope<T> {
  data: T;
}

/**
 * Organizar el estado por la API real es legítimo: es setup, y ya ejercita el
 * backend. El viaje que se juzga (leer el plan) sí pasa por la UI.
 */

export async function createProduct(
  request: APIRequestContext,
  token: string,
  name: string,
  unit: string,
): Promise<number> {
  const res = await request.post(`${API_URL}/shopping/products`, {
    headers: authHeaders(token),
    data: { name, unit },
  });
  const body = await readJson<Envelope<{ id: number }>>(res);
  return body.data.id;
}

export async function createHabit(
  request: APIRequestContext,
  token: string,
  habit: { productId: number; weeklyQuantity: number; unit: string },
): Promise<void> {
  const res = await request.post(`${API_URL}/shopping/consumption-habits`, {
    headers: authHeaders(token),
    data: {
      product_id: habit.productId,
      weekly_quantity: habit.weeklyQuantity,
      unit: habit.unit,
    },
  });
  await readJson<unknown>(res);
}

export async function createPantryItem(
  request: APIRequestContext,
  token: string,
  item: { productId: number; quantity: number; unit: string; expiresOn?: string | null },
): Promise<void> {
  const res = await request.post(`${API_URL}/shopping/pantry-items`, {
    headers: authHeaders(token),
    data: {
      product_id: item.productId,
      quantity: item.quantity,
      unit: item.unit,
      acquisition_source: 'purchased',
      expires_on: item.expiresOn ?? null,
    },
  });
  await readJson<unknown>(res);
}

export interface PlanLine {
  product_id: number;
  product_name: string;
  needed_quantity: number;
  available_quantity: number;
  expired_quantity: number;
  to_buy_quantity: number;
}

export interface PlanCeiling {
  amount: number;
  spent: number;
  remaining: number;
  is_exceeded: boolean;
  overspend: number;
}

export interface WeeklyPlan {
  lines: PlanLine[];
  covered: unknown[];
  ceiling_state: string;
  ceiling: PlanCeiling | null;
}

export interface CategoryRow {
  id: number;
  name: string;
  type: string;
}

/** Las categorías que el alta sembró para el usuario. */
export async function listCategories(
  request: APIRequestContext,
  token: string,
): Promise<CategoryRow[]> {
  const res = await request.get(`${API_URL}/all-categories`, {
    headers: authHeaders(token),
  });
  const body = await readJson<CategoryRow[] | Envelope<CategoryRow[]>>(res);
  return Array.isArray(body) ? body : body.data;
}

export async function setFoodBudget(
  request: APIRequestContext,
  token: string,
  budget: { monthlyAmount: number; shoppingDay: number; categoryIds: number[] },
): Promise<void> {
  const res = await request.put(`${API_URL}/shopping/food-budget`, {
    headers: authHeaders(token),
    data: {
      monthly_amount: budget.monthlyAmount,
      shopping_day: budget.shoppingDay,
      category_ids: budget.categoryIds,
    },
  });
  await readJson<unknown>(res);
}

export async function createExpense(
  request: APIRequestContext,
  token: string,
  expense: { amount: number; categoryId: number; dateOperation: string; description: string },
): Promise<void> {
  const res = await request.post(`${API_URL}/transactions`, {
    headers: authHeaders(token),
    data: {
      amount: expense.amount,
      date_operation: expense.dateOperation,
      type_transaction: 'expense',
      category_id: expense.categoryId,
      detail_description: expense.description,
    },
  });
  await readJson<unknown>(res);
}

export interface ParetoBand {
  id: number;
  name: string;
  percentage: number;
}

export interface ParetoBandReport {
  id: number;
  name: string;
  percentage: number;
  actual_percentage: number;
  monthly_budget: number;
  spent: number;
  available_budget: number;
  percentage_spent: number;
  total_budgeted: number;
}

/** Las bandas que el alta sembró (Fijos, Variables, Ahorro). */
export async function listParetoBands(
  request: APIRequestContext,
  token: string,
): Promise<ParetoBand[]> {
  const res = await request.get(`${API_URL}/all-pareto-classification`, {
    headers: authHeaders(token),
  });
  const body = await readJson<ParetoBand[] | Envelope<ParetoBand[]>>(res);
  return Array.isArray(body) ? body : body.data;
}

/** Crea una categoría de gasto con presupuesto y banda, que es lo que pesa en el reporte. */
export async function createBudgetedCategory(
  request: APIRequestContext,
  token: string,
  category: { name: string; monthlyBudget: number; bandId: number },
): Promise<number> {
  const res = await request.post(`${API_URL}/categories`, {
    headers: authHeaders(token),
    data: {
      name: category.name,
      type: 'expense',
      monthly_budget: category.monthlyBudget,
      pareto_classification_id: category.bandId,
    },
  });
  const body = await readJson<{ id: number }>(res);
  return body.id;
}

/** El reporte de bandas tal como lo lee la pantalla: un paginador con `data`. */
export async function fetchParetoReport(
  request: APIRequestContext,
  token: string,
  month: number,
  year: number,
): Promise<ParetoBandReport[]> {
  const res = await request.get(
    `${API_URL}/pareto-classification?month=${month}&year=${year}&per_page=50&page=1`,
    { headers: authHeaders(token) },
  );
  const body = await readJson<Envelope<ParetoBandReport[]>>(res);
  return body.data;
}



export async function fetchWeeklyPlan(
  request: APIRequestContext,
  token: string,
): Promise<WeeklyPlan> {
  const res = await request.get(`${API_URL}/shopping/weekly-plan`, {
    headers: authHeaders(token),
  });
  const body = await readJson<Envelope<WeeklyPlan>>(res);
  return body.data;
}

/** Total de transacciones del usuario, para probar que planear no escribe. */
export async function transactionTotal(
  request: APIRequestContext,
  token: string,
): Promise<number> {
  const res = await request.get(`${API_URL}/transactions?per_page=1`, {
    headers: authHeaders(token),
  });
  const body = await readJson<{ total?: number; data?: unknown[] }>(res);
  return body.total ?? (Array.isArray(body.data) ? body.data.length : 0);
}
