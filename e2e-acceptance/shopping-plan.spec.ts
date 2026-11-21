import { expect, test } from '@playwright/test';
import { registerUser } from './support/backend';
import {
  createHabit,
  createPantryItem,
  createProduct,
  fetchWeeklyPlan,
  transactionTotal,
} from './support/seed';

const daysAgo = (days: number): string => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

/**
 * Primer viaje de aceptación de `shopping`. Un caso representativo, no los
 * edge cases: la matemática fina ya vive en `ShoppingPlanServiceTest` y el
 * contrato de la API en `WeeklyPlanEndpointTest`. Aquí solo se prueba que las
 * piezas encajan de punta a punta y que el plan es de solo lectura.
 */
test.describe('shopping · plan (aceptación, backend real)', () => {
  test('compra el hábito menos la despensa, relista lo vencido y no escribe', async ({
    page,
    request,
  }, testInfo) => {
    const session = await registerUser(request);

    const tag = Date.now().toString(36);
    const arrozName = `Arroz ${tag}`;
    const lecheName = `Leche ${tag}`;

    const arrozId = await createProduct(request, session.token, arrozName, 'kg');
    const lecheId = await createProduct(request, session.token, lecheName, 'l');

    await createHabit(request, session.token, { productId: arrozId, weeklyQuantity: 2, unit: 'kg' });
    await createHabit(request, session.token, { productId: lecheId, weeklyQuantity: 1, unit: 'l' });

    // 2 kg de hábito − 0.5 kg de despensa = 1.5 kg a comprar.
    await createPantryItem(request, session.token, { productId: arrozId, quantity: 0.5, unit: 'kg' });

    // Una despensa vencida no cubre: la leche debe reaparecer en la lista.
    await createPantryItem(request, session.token, {
      productId: lecheId,
      quantity: 1,
      unit: 'l',
      expiresOn: daysAgo(3),
    });

    const transactionsBefore = await transactionTotal(request, session.token);

    // La sesión es un JWT real; el navegador lo lee de localStorage.
    await page.addInitScript((token: string) => {
      window.localStorage.setItem('token', token);
    }, session.token);

    await page.goto('/shopping/plan');

    await expect(page.getByText(arrozName)).toBeVisible();
    await expect(page.getByText('Comprar 1.5 kg')).toBeVisible();
    await expect(page.getByText(lecheName)).toBeVisible();
    await expect(page.getByText('Comprar 1 l')).toBeVisible();

    // Efecto secundario: abrir y leer el plan no escribe transacciones.
    const transactionsAfter = await transactionTotal(request, session.token);
    expect(transactionsAfter, 'planear no debe crear transacciones').toBe(transactionsBefore);

    // Evidencia: el JSON real que consumió la pantalla, no un proxy.
    const plan = await fetchWeeklyPlan(request, session.token);
    const lecheLine = plan.lines.find((line) => line.product_id === lecheId);
    expect(lecheLine, 'la leche debe seguir en la lista pese a tener despensa vencida').toBeTruthy();
    expect(Number(lecheLine?.available_quantity)).toBe(0);
    expect(Number(lecheLine?.expired_quantity)).toBe(1);

    await testInfo.attach('weekly-plan.json', {
      body: JSON.stringify(plan, null, 2),
      contentType: 'application/json',
    });
    await testInfo.attach('plan.png', {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });
});
