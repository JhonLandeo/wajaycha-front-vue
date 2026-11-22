import { test, expect } from '@playwright/test';
import { refuseUndeclaredCalls, signIn, stub } from './support/api';

/**
 * La lectura que existe sin tabla: el backend la deriva de los movimientos y la
 * pantalla solo presenta lo que ya viene calculado. Por eso acá se fija la forma
 * exacta del contrato —merchant, cadencia, costo anual— y no una lógica de
 * detección que ya cubren los tests del backend.
 */
const REPORT = {
  window_months: 24,
  count: 2,
  monthly_total: 1225.9,
  annual_total: 14710.8,
  charges: [
    {
      merchant: 'ALQUILER DEPARTAMENTO',
      cadence: 'monthly',
      cadence_label: 'Mensual',
      amount: 1200,
      average_amount: 1200,
      occurrences: 24,
      last_charged_on: '2026-11-01',
      next_expected_on: '2026-12-01',
      monthly_equivalent: 1200,
      annual_equivalent: 14400
    },
    {
      merchant: 'NETFLIX',
      cadence: 'monthly',
      cadence_label: 'Mensual',
      amount: 25.9,
      average_amount: 25.9,
      occurrences: 12,
      last_charged_on: '2026-11-05',
      next_expected_on: '2026-12-05',
      monthly_equivalent: 25.9,
      annual_equivalent: 310.8
    }
  ]
};

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
  await signIn(page);
});

test('muestra el costo anual y cada cargo detectado', async ({ page }) => {
  await stub(page, '/recurring', { data: REPORT });
  await page.goto('/recurring');

  await expect(page.getByRole('heading', { name: 'Cargos recurrentes' })).toBeVisible();
  await expect(page.getByText('ALQUILER DEPARTAMENTO')).toBeVisible();
  await expect(page.getByText('NETFLIX')).toBeVisible();

  // El titular es lo que cuesta el año, no el acumulado del mes.
  await expect(page.getByText('S/ 14,710.80')).toBeVisible();
  await expect(page.getByText('S/ 14,400.00')).toBeVisible();
});

test('no inventa cargos cuando no hay ninguna coincidencia', async ({ page }) => {
  await stub(page, '/recurring', {
    data: { window_months: 24, count: 0, monthly_total: 0, annual_total: 0, charges: [] }
  });
  await page.goto('/recurring');

  await expect(page.getByText('Todavía no hay cargos recurrentes.')).toBeVisible();
});

test('distingue un error de una lista vacía', async ({ page }) => {
  await stub(page, '/recurring', { message: 'boom' }, 500);
  await page.goto('/recurring');

  await expect(page.getByText('No se pudieron leer tus cargos recurrentes.')).toBeVisible();
});
