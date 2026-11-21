import { expect, test } from '@playwright/test';
import { registerUser } from './support/backend';
import {
  createExpense,
  createHabit,
  createProduct,
  fetchWeeklyPlan,
  listCategories,
  setFoodBudget,
} from './support/seed';

/** Hoy en Lima, que es la zona con la que el backend decide el mes del gasto. */
const todayInLima = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

/**
 * Segundo viaje de aceptación: el presupuesto de comida.
 *
 * Prueba la costura completa: `PUT food-budget` → el gasto del mes se suma desde
 * las transacciones reales → `weekly-plan` resuelve el techo → la UI lo pinta.
 * El cálculo interno ya vive en `WeeklyPlanEndpointTest`; aquí importa que las
 * piezas, juntas y reales, produzcan lo que el usuario ve.
 */
test.describe('shopping · presupuesto (aceptación, backend real)', () => {
  test('el techo descuenta el gasto del mes y la pantalla lo muestra', async ({
    page,
    request,
  }, testInfo) => {
    const session = await registerUser(request);

    const categories = await listCategories(request, session.token);
    const grocery =
      categories.find((category) => category.type === 'expense' && category.name.includes('Supermercado')) ??
      categories.find((category) => category.type === 'expense');
    expect(grocery, 'el alta debe sembrar una categoría de gasto').toBeTruthy();
    const categoryId = grocery!.id;

    // Techo de S/ 300 sobre la categoría de súper, y S/ 120 gastados este mes.
    await setFoodBudget(request, session.token, {
      monthlyAmount: 300,
      shoppingDay: 7,
      categoryIds: [categoryId],
    });
    await createExpense(request, session.token, {
      amount: 120,
      categoryId,
      dateOperation: todayInLima(),
      description: 'Compra de aceptación',
    });

    // Un hábito para que el plan tenga una línea que mirar.
    const tag = Date.now().toString(36);
    const productId = await createProduct(request, session.token, `Arroz ${tag}`, 'kg');
    await createHabit(request, session.token, { productId, weeklyQuantity: 1, unit: 'kg' });

    await page.addInitScript((token: string) => {
      window.localStorage.setItem('token', token);
    }, session.token);
    await page.goto('/shopping/plan');

    await expect(page.getByText('Te quedan S/ 180.00')).toBeVisible();

    // Evidencia: el techo real que resolvió el backend.
    const plan = await fetchWeeklyPlan(request, session.token);
    expect(plan.ceiling_state).toBe('set');
    expect(plan.ceiling, 'el plan debe traer el techo resuelto').toBeTruthy();
    expect(Number(plan.ceiling?.amount)).toBe(300);
    expect(Number(plan.ceiling?.spent)).toBe(120);
    expect(Number(plan.ceiling?.remaining)).toBe(180);

    await testInfo.attach('weekly-plan.json', {
      body: JSON.stringify(plan, null, 2),
      contentType: 'application/json',
    });
    await testInfo.attach('presupuesto.png', {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });
});
