import { test, expect, type Page } from '@playwright/test';
import { recordCalls, refuseUndeclaredCalls, signIn, stub } from './support/api';

/**
 * El caso real: un pago que entro por foto de Telegram y volvio a entrar por el
 * Excel de Yape. Las descripciones no coinciden — una la escribio Gemini, la otra
 * la registro Yape — asi que ninguna comparacion de texto los junta.
 */
const CANDIDATE = {
  id: 3,
  detected_at: '2026-08-12T14:00:00.000Z',
  transaction: {
    id: 41,
    amount: '25.50',
    type_transaction: 'expense',
    date_operation: '2026-08-10T19:31:00.000Z',
    source_type: 'import_app',
    description: 'JUAN PEREZ RODRIGUEZ',
    message: null
  },
  candidate: {
    id: 40,
    amount: '25.50',
    type_transaction: 'expense',
    date_operation: '2026-08-10T19:30:00.000Z',
    source_type: 'capture',
    description: 'bodega de la esquina',
    message: null
  }
};

/**
 * El listado y las dos rutas de resolucion se declaran por separado: el `*` de
 * `stub` no cruza barras, asi que `/reconciliation-candidates*` no alcanza a
 * `/reconciliation-candidates/3/confirm` y esa llamada caeria en el 501 que
 * `refuseUndeclaredCalls` devuelve.
 */
/** El par que el sistema unifico solo: seis segundos de diferencia. */
const AUTO_MERGED = {
  id: 8,
  resolved_at: '2026-08-12T14:00:00.000Z',
  transaction: {
    id: 61,
    amount: '40.00',
    type_transaction: 'expense',
    date_operation: '2026-08-10T19:30:06.000Z',
    source_type: 'import_app',
    description: 'ROSA QUISPE MAMANI',
    message: null
  },
  candidate: {
    id: 60,
    amount: '40.00',
    type_transaction: 'expense',
    date_operation: '2026-08-10T19:30:00.000Z',
    source_type: 'capture',
    description: 'pollería del jirón',
    message: null
  }
};

const withPending = async (page: Page) => {
  await stub(page, '/reconciliation-candidates', { data: [CANDIDATE] });
  await stub(page, '/reconciliation-candidates/auto-merged', { data: [] });
  await stub(page, '/reconciliation-candidates/3/confirm', { data: { id: 3, status: 'confirmed' } });
  await stub(page, '/reconciliation-candidates/3/reject', { data: { id: 3, status: 'rejected' } });
};

const withAutoMerged = async (page: Page) => {
  await stub(page, '/reconciliation-candidates', { data: [] });
  await stub(page, '/reconciliation-candidates/auto-merged', { data: [AUTO_MERGED] });
  await stub(page, '/reconciliation-candidates/8/undo', { data: { id: 8, status: 'rejected' } });
};

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
  await signIn(page);
});

test('muestra los dos lados del posible duplicado', async ({ page }) => {
  await withPending(page);
  await page.goto('/duplicates');

  await expect(page.getByText('bodega de la esquina')).toBeVisible();
  await expect(page.getByText('JUAN PEREZ RODRIGUEZ')).toBeVisible();
  // `exact` porque el texto introductorio de la pantalla tambien nombra el Excel
  // de Yape, y sin esto el localizador resuelve a dos elementos.
  await expect(page.getByText('Foto por Telegram', { exact: true })).toBeVisible();
  await expect(page.getByText('Excel de Yape', { exact: true })).toBeVisible();
});

test('avisa que hasta decidir el movimiento sigue contando dos veces', async ({ page }) => {
  await withPending(page);
  await page.goto('/duplicates');

  await expect(page.getByText(/siguen sumando dos veces/i)).toBeVisible();
});

test('unifica el par y lo saca de la lista', async ({ page }) => {
  await withPending(page);
  const calls = recordCalls(page, '/reconciliation-candidates');

  await page.goto('/duplicates');
  await page.getByRole('button', { name: /mismo movimiento/i }).click();

  await expect(page.getByText('No hay nada por revisar')).toBeVisible();
  expect(calls.some((url) => url.pathname.endsWith('/3/confirm'))).toBe(true);
});

test('separa el par sin unificarlo', async ({ page }) => {
  await withPending(page);
  const calls = recordCalls(page, '/reconciliation-candidates');

  await page.goto('/duplicates');
  await page.getByRole('button', { name: /son distintos/i }).click();

  await expect(page.getByText('No hay nada por revisar')).toBeVisible();
  expect(calls.some((url) => url.pathname.endsWith('/3/reject'))).toBe(true);
});

test('conserva la tarjeta cuando el servidor rechaza la respuesta', async ({ page }) => {
  await withPending(page);
  await stub(page, '/reconciliation-candidates/3/confirm', { message: 'no' }, 500);

  await page.goto('/duplicates');
  await page.getByRole('button', { name: /mismo movimiento/i }).click();

  // Sacarla igual dejaria al usuario creyendo que resolvio algo que no se guardo.
  await expect(page.getByText('bodega de la esquina')).toBeVisible();
});

test('no muestra nada por revisar cuando no hay sospechas', async ({ page }) => {
  await stub(page, '/reconciliation-candidates', { data: [] });
  await stub(page, '/reconciliation-candidates/auto-merged', { data: [] });
  await page.goto('/duplicates');

  await expect(page.getByText('No hay nada por revisar')).toBeVisible();
});

/** El recibo dice cuantos, y el detalle recien aparece si el usuario lo pide. */
const expandReceipt = (page: Page) => page.getByRole('button', { name: /unificamos/i }).click();

test('resume lo que el sistema unificó en una sola línea', async ({ page }) => {
  await withAutoMerged(page);
  await page.goto('/duplicates');

  // Sin esta seccion, decidir solo seria decidir en silencio. Pero un acierto no
  // deberia cobrarle atencion al usuario: el recibo dice que paso, plegado.
  await expect(page.getByText('Unificados automáticamente')).toBeVisible();
  await expect(page.getByRole('button', { name: /unificamos 1 movimiento/i })).toBeVisible();
  await expect(page.getByText('No hay nada por revisar')).toBeHidden();

  // ESTE es el caso: el detalle no está, y por lo tanto tampoco su botón. Con
  // decenas de unificaciones esta pantalla era una pared de tarjetas con acción.
  await expect(page.getByText('pollería del jirón')).toBeHidden();
  await expect(page.getByRole('button', { name: /sepáralos/i })).toBeHidden();
});

test('abre el detalle de lo unificado cuando el usuario lo pide', async ({ page }) => {
  await withAutoMerged(page);
  await page.goto('/duplicates');
  await expandReceipt(page);

  await expect(page.getByText('pollería del jirón')).toBeVisible();
  await expect(page.getByText('ROSA QUISPE MAMANI')).toBeVisible();
});

test('no pide decidir sobre lo que ya unificó solo', async ({ page }) => {
  await withAutoMerged(page);
  await page.goto('/duplicates');
  await expandReceipt(page);

  await expect(page.getByRole('button', { name: /sepáralos/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /mismo movimiento/i })).toBeHidden();
});

test('separa un par que el sistema había unificado', async ({ page }) => {
  await withAutoMerged(page);
  const calls = recordCalls(page, '/reconciliation-candidates');

  await page.goto('/duplicates');
  await expandReceipt(page);
  await page.getByRole('button', { name: /sepáralos/i }).click();

  await expect(page.getByText('No hay nada por revisar')).toBeVisible();
  expect(calls.some((url) => url.pathname.endsWith('/8/undo'))).toBe(true);
});
