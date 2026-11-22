import type { Page } from '@playwright/test';
import { emptyPage, stub, stubEmptyDashboard } from './api';
import { plan, stubShopping } from './shopping';

/** Every screen a signed-in user can reach, answered with nothing to show. */
export async function stubEverySection(page: Page) {
  await stubEmptyDashboard(page);
  await stub(page, '/pareto-classification', { data: [], total: 0 });
  await stub(page, '/categories', emptyPage);
  await stub(page, '/income-sources', { data: [] });
  await stub(page, '/all-categories', []);
  await stub(page, '/transactions', emptyPage);
  await stub(page, '/tags', []);
  await stub(page, '/imports', emptyPage);
  await stub(page, '/get-bank', []);
  await stub(page, '/get-service', []);
  await stub(page, '/reconciliation-candidates', { data: [] });
  await stub(page, '/reconciliation-candidates/auto-merged', { data: [] });
  await stub(page, '/recurring', {
    data: { window_months: 24, count: 0, monthly_total: 0, annual_total: 0, charges: [] },
  });
  await stubShopping(page, { plan: plan({ lines: [], covered: [], estimate: null }) });
}

export const SECTIONS = [
  ['Dashboard', '/dashboard'],
  ['Pareto', '/pareto'],
  ['Ingreso', '/income'],
  ['Categoria', '/category'],
  ['Movimientos', '/transaction'],
  ['Importaciones', '/import'],
  ['Telegram', '/telegram'],
  ['Duplicados', '/duplicates'],
  ['Alimentación', '/shopping'],
  ['Recurrentes', '/recurring']
] as const;
