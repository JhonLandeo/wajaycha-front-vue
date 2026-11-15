import type { Page, Route } from '@playwright/test';

/**
 * The browser-level API double for the Playwright suite.
 *
 * The bundle is built pointing at `<baseURL>/api` (see playwright.config.ts), so
 * every backend call is same-origin and interceptable. Nothing here can reach a
 * real environment.
 */

export const SESSION = {
  token: 'e2e-token',
  user: { id: 1, name: 'Jhon Landeo', email: 'jhon@wajaycha.pe' }
};

type Json = Record<string, unknown> | unknown[];

const json = (route: Route, body: Json, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

/** An empty page envelope shaped the way the repositories expect it. */
export const emptyPage = {
  from: 0,
  to: 0,
  current_page: 1,
  data: [],
  total: 0,
  per_page: 10,
  last_page: 1
};

/**
 * Fails any backend call the test did not declare, the same way the Vitest suite
 * treats an unhandled request. A route that silently 404s would otherwise look
 * like an empty screen instead of a missing stub.
 */
export async function refuseUndeclaredCalls(page: Page) {
  await page.route('**/api/**', (route) =>
    json(route, { message: `Unstubbed call: ${new URL(route.request().url()).pathname}` }, 501)
  );
}

/**
 * The trailing `*` matters: Playwright matches the glob against the whole URL,
 * query string included, so a bare `/imports` would never match `/imports?page=1`.
 * `*` does not cross a `/`, so this still cannot swallow `/imports/9/download`.
 */
export async function stub(page: Page, path: string, body: Json, status = 200) {
  await page.route(`**/api${path}*`, (route) => json(route, body, status));
}

/** Every panel the dashboard requests on load, answered with nothing to show. */
export async function stubEmptyDashboard(page: Page) {
  await stub(page, '/kpi-data', []);
  await stub(page, '/top-data', { top_five_expenses: [], top_five_incomes: [] });
  await stub(page, '/monthly-data', []);
  await stub(page, '/transaction-by-category', []);
  await stub(page, '/pace-data', {
    year: 2026,
    month: 1,
    days_in_month: 31,
    days_elapsed: 0,
    is_current_month: false,
    is_complete_month: false,
    category_count: 0,
    monthly_budget: 0,
    spent: 0,
    remaining: 0,
    percentage_used: 0,
    pace_budget_to_date: 0,
    projected: null,
    status: 'no_budget',
    daily: []
  });
}

/** A page envelope carrying the given rows. */
export const pageOf = (rows: unknown[], over: Record<string, unknown> = {}) => ({
  ...emptyPage,
  data: rows,
  total: rows.length,
  from: rows.length ? 1 : 0,
  to: rows.length,
  ...over
});

/** Records every request the app makes to a path, for asserting on afterwards. */
export function recordCalls(page: Page, pathFragment: string) {
  const urls: URL[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.includes(pathFragment)) urls.push(url);
  });
  return urls;
}

/** Puts a session in place without driving the login form. */
export async function signIn(page: Page) {
  await page.addInitScript((session) => {
    window.localStorage.setItem('token', (session as typeof SESSION).token);
    window.localStorage.setItem('auth', JSON.stringify({ auth: session }));
  }, SESSION);
}
