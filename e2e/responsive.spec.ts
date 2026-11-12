import { test, expect, type Page } from '@playwright/test';
import { pageOf, refuseUndeclaredCalls, signIn, stub, stubEmptyDashboard } from './support/api';
import { estimate, habit, line, pantryItem, plan, stubShopping, unknownPrice } from './support/shopping';

/**
 * Every route, measured at phone width.
 *
 * This exists instead of hand-auditing two dozen files. The responsive rules
 * live in a handful of shared places — the shell, the table, the breadcrumbs —
 * so a regression in any one of them breaks many screens at once, and a check
 * that walks every route catches that where reading a diff does not.
 *
 * None of it is visible to jsdom: a media query, a transform and a bounding box
 * all need a real engine.
 */
test.use({ viewport: { width: 360, height: 740 } });

/** WCAG 2.2 AA, 2.5.8 Target Size (Minimum). Apple asks for 44; this is the floor. */
const MIN_TARGET = 24;

const ROW = {
  id: 1,
  name: 'SUPERMERCADOS PERUANOS SA PLAZA VEA',
  detail_name: 'SUPERMERCADOS PERUANOS SA PLAZA VEA',
  amount: -1234.56,
  date_operation: '2026-08-01',
  type_transaction: 'expense',
  category: { id: 1 },
  category_id: 1,
  source_type: 'bank',
  is_manual: true,
  monthly_budget: 1200,
  percentage: 60,
  actual_percentage: 55,
  spent: 900,
  available_budget: 300,
  percentage_spent: 75,
  total: 5,
  status: 'completed',
  file_name: 'extracto-agosto.pdf'
};

async function stubEverything(page: Page) {
  await stubEmptyDashboard(page);
  await stub(page, '/pareto-classification', { data: [ROW], total: 1 });
  await stub(page, '/all-pareto-classification', [ROW]);
  await stub(page, '/categories', pageOf([ROW]));
  await stub(page, '/all-categories', [ROW]);
  await stub(page, '/transactions', pageOf([ROW], { total: 200, last_page: 20, to: 10 }));
  await stub(page, '/tags', []);
  await stub(page, '/imports', pageOf([ROW]));
  await stub(page, '/get-bank', [ROW]);
  await stub(page, '/get-service', [ROW]);
  await stub(page, '/reconciliation-candidates', { data: [] });
  await stub(page, '/reconciliation-candidates/auto-merged', { data: [] });
  await stub(page, '/channel-identities', []);
  await stub(page, '/channel-link-token', { token: 'abc', deep_link: 'https://t.me/bot?start=abc' });
  await stubShopping(page, {
    plan: plan({
      lines: [line(), line({ product_id: 9, product_name: 'Quinua', price: unknownPrice() })],
      estimate: estimate({ priced_lines: 1, unpriced_lines: 1, is_partial: true })
    }),
    pantry: [pantryItem({ expires_on: '2020-01-01T00:00:00.000000Z' })],
    habits: [habit()]
  });
}

/**
 * @returns one line per problem, empty when the screen is sound.
 */
async function problemsOn(page: Page) {
  return page.evaluate(({ width, minTarget }) => {
    const found: string[] = [];

    const describe = (el: Element) => {
      const cls = (el.className || '').toString().split(' ').filter(Boolean).slice(0, 2).join('.');
      return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}`;
    };

    for (const el of Array.from(document.querySelectorAll('body *'))) {
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;

      // Lo de adentro de un <svg> no es layout, y además miente: un <svg> trae
      // `overflow: hidden` de fábrica, así que el recorrido hacia arriba frenaba
      // en él y daba por "sin scroller" a un icono que vive dentro de una tabla
      // que sí scrollea. Dos falsos positivos por cada ícono.
      if (el.closest('svg')) continue;

      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.opacity === '0') continue;

      // Un ancestro que scrollea CONTIENE el desborde: la tabla es más ancha
      // que su caja a propósito. Se busca el primero de los dos, y solo se
      // reporta cuando el que aparece antes es uno que recorta.
      let clipper: Element | null = null;
      let scroller: Element | null = null;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const overflow = getComputedStyle(p).overflowX;
        if (overflow === 'auto' || overflow === 'scroll') { scroller = p; break; }
        if (overflow === 'hidden') { clipper = p; break; }
      }

      if (clipper && !scroller) {
        const limit = clipper.getBoundingClientRect();
        if (limit.width > 0 && box.right > limit.right + 1) {
          found.push(`recortado: ${describe(el)} se sale ${Math.round(box.right - limit.right)}px de ${describe(clipper)}`);
        }
      }

      if (!scroller && box.right > width + 1) {
        found.push(`fuera de pantalla: ${describe(el)} (+${Math.round(box.right - width)}px)`);
      }

      const interactive = el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button';
      if (interactive && (box.width < minTarget || box.height < minTarget)) {
        found.push(`objetivo táctil: ${describe(el)} mide ${Math.round(box.width)}x${Math.round(box.height)}`);
      }
    }

    return Array.from(new Set(found));
  }, { width: 360, minTarget: MIN_TARGET });
}

const PUBLIC_ROUTES = ['/login', '/register', '/una-ruta-que-no-existe'];
const PRIVATE_ROUTES = ['/dashboard', '/pareto', '/pareto/1', '/category', '/transaction', '/import', '/telegram', '/duplicates', '/shopping', '/shopping/plan', '/shopping/today', '/shopping/menu', '/shopping/menu/list', '/shopping/despensa', '/shopping/despensa/habitos', '/shopping/recetario'];

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

for (const route of PUBLIC_ROUTES) {
  test(`${route} cabe en un teléfono`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('body')).toBeVisible();

    expect(await problemsOn(page)).toEqual([]);
  });
}

for (const route of PRIVATE_ROUTES) {
  test(`${route} cabe en un teléfono`, async ({ page }) => {
    await signIn(page);
    await stubEverything(page);
    await page.goto(route);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible();

    expect(await problemsOn(page)).toEqual([]);
  });
}

/**
 * The page itself must never scroll sideways. Wide content is allowed — the
 * movements table is wider than a phone on purpose — but it has to scroll
 * inside its own box rather than dragging the layout with it.
 */
for (const route of PRIVATE_ROUTES) {
  test(`${route} no arrastra la página de costado`, async ({ page }) => {
    await signIn(page);
    await stubEverything(page);
    await page.goto(route);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );

    expect(overflow).toBe(0);
  });
}
