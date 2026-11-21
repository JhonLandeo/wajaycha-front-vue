import { expect, test } from '@playwright/test';
import { registerUser } from './support/backend';
import {
  createBudgetedCategory,
  createExpense,
  fetchParetoReport,
  listParetoBands,
} from './support/seed';

/** Fecha y periodo en Lima, que es la zona con la que el backend decide el mes. */
const limaToday = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

const limaPeriod = (): { year: number; month: number } => {
  const [year, month] = limaToday().split('-');
  return { year: Number(year), month: Number(month) };
};

/**
 * Tercer viaje de aceptación: el reporte de bandas de Pareto.
 *
 * Prueba la costura completa: categorías reales con banda y presupuesto →
 * transacciones reales → `pareto-classification` agrega por banda y periodo →
 * la pantalla pinta el gasto. La aritmética del builder ya vive en
 * `ParetoReportBuilderTest`; aquí solo importa que el sistema real la conecte.
 */
test.describe('pareto · bandas (aceptación, backend real)', () => {
  test('el gasto real cae en su banda y la pantalla lo muestra', async ({
    page,
    request,
  }, testInfo) => {
    const session = await registerUser(request);

    const bands = await listParetoBands(request, session.token);
    const variables = bands.find((band) => band.name.includes('Variables'));
    const fijos = bands.find((band) => band.name.includes('Fijos'));
    expect(variables, 'el alta debe sembrar la banda Variables').toBeTruthy();
    expect(fijos, 'el alta debe sembrar la banda Fijos').toBeTruthy();

    const tag = Date.now().toString(36);

    // Dos categorías con presupuesto, una por banda: 500 + 500 = 1.000.
    const comidaId = await createBudgetedCategory(request, session.token, {
      name: `Comida ${tag}`,
      monthlyBudget: 500,
      bandId: variables!.id,
    });
    await createBudgetedCategory(request, session.token, {
      name: `Casa ${tag}`,
      monthlyBudget: 500,
      bandId: fijos!.id,
    });

    // S/ 200 gastados este mes en la banda Variables.
    const { year, month } = limaPeriod();
    await createExpense(request, session.token, {
      amount: 200,
      categoryId: comidaId,
      dateOperation: limaToday(),
      description: 'Mercado de aceptación',
    });

    await page.addInitScript((token: string) => {
      window.localStorage.setItem('token', token);
    }, session.token);
    await page.goto('/pareto');

    await expect(page.getByText('Variables', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('S/ 200.00').first()).toBeVisible();

    // Evidencia: el reporte real que consumió la pantalla.
    const report = await fetchParetoReport(request, session.token, month, year);
    const variablesReport = report.find((band) => band.id === variables!.id);
    const fijosReport = report.find((band) => band.id === fijos!.id);
    expect(variablesReport, 'el reporte debe traer la banda Variables').toBeTruthy();
    expect(fijosReport, 'el reporte debe traer la banda Fijos').toBeTruthy();

    expect(Number(variablesReport?.spent)).toBe(200);
    expect(Number(variablesReport?.monthly_budget)).toBe(500);
    expect(Number(variablesReport?.available_budget)).toBe(300);
    expect(Number(variablesReport?.percentage_spent)).toBe(40);
    expect(Number(variablesReport?.actual_percentage)).toBe(50);

    expect(Number(fijosReport?.spent)).toBe(0);
    expect(Number(fijosReport?.monthly_budget)).toBe(500);
    expect(Number(fijosReport?.actual_percentage)).toBe(50);

    await testInfo.attach('pareto.json', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json',
    });
    await testInfo.attach('pareto.png', {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });
});
