import { test, expect, type Page } from '@playwright/test';
import { emptyPage, pageOf, refuseUndeclaredCalls, signIn, stub } from './support/api';

/**
 * This spec exists to close the one gap nothing else in the frontend covers:
 * that the chosen file actually reaches the backend. The Vitest contract tests
 * cannot see a multipart body — MSW's XHR bridge stringifies the FormData before
 * the handler ever sees it. A real browser has no such problem.
 */

const BANKS = [
  { id: 'bcp', name: 'BCP' },
  { id: 'bbva', name: 'BBVA' }
];

const IMPORT_ROW = {
  id: 9,
  name: 'estado-agosto.pdf',
  extension: 'pdf',
  financial_entity: 'BCP',
  payment_service: null,
  status: 'completed',
  status_label: 'Completado',
  created_at: '2026-08-01'
};

/**
 * ModalDialog hardcodes `aria-hidden="true"` on its root, so the whole dialog is
 * outside the accessibility tree and role-based locators find nothing inside it.
 * It is the same defect pinned in test/components/ModalDialog.test.ts. Until that
 * is fixed the dialog has to be driven structurally.
 */
const saveButton = (page: Page) => page.locator('button[type="submit"]');

const pickBank = async (page: Page, name = 'BCP') => {
  await page.locator('#financialSelected').click();
  await page.locator('.vs__dropdown-option').filter({ hasText: name }).click();
  await expect(page.locator('.vs__selected').filter({ hasText: name })).toBeVisible();
};

const statement = () => ({
  name: 'estado-cuenta.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4 contenido de prueba')
});

async function openImports(page: Page, rows: unknown[] = []) {
  await signIn(page);
  await stub(page, '/get-bank', BANKS);
  await stub(page, '/get-service', []);
  await stub(page, '/imports', rows.length ? pageOf(rows) : emptyPage);
  await page.goto('/import');
}

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

test.describe('the imports screen', () => {
  test('offers both ways of importing', async ({ page }) => {
    await openImports(page);

    await expect(page.getByRole('button', { name: 'Importar PDF' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Importar Yape' })).toBeVisible();
  });

  test('lists what has already been imported', async ({ page }) => {
    await openImports(page, [IMPORT_ROW]);

    await expect(page.getByRole('cell', { name: 'estado-agosto.pdf', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Completado' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'BCP' })).toBeVisible();
  });

  test('says so when nothing has been imported yet', async ({ page }) => {
    await openImports(page);

    await expect(page.getByText('No hay datos disponibles.')).toBeVisible();
  });
});

test.describe('importing a bank statement', () => {
  test('offers the banks the API returned', async ({ page }) => {
    await openImports(page);

    await page.getByRole('button', { name: 'Importar PDF' }).click();

    await expect(page.locator('#financialSelected')).toBeVisible();
    await page.locator('#financialSelected').click();
    await expect(page.locator('.vs__dropdown-option')).toHaveText(['BCP', 'BBVA']);
  });

  test('refuses to upload with no bank and no file chosen', async ({ page }) => {
    await openImports(page);
    await page.getByRole('button', { name: 'Importar PDF' }).click();

    await saveButton(page).click();

    await expect(page.getByText('El banco es obligatorio')).toBeVisible();
  });

  // The assertion this whole file was written for.
  test('sends the chosen file as a multipart part, with its bank and password', async ({ page }) => {
    await openImports(page);
    await stub(page, '/imports', { ok: true });
    await page.getByRole('button', { name: 'Importar PDF' }).click();

    await pickBank(page);
    await page.locator('#pdfFile').setInputFiles(statement());
    await page.locator('#pdfPassword').fill('clave-del-pdf');

    const upload = page.waitForRequest(
      (request) => request.url().includes('/api/imports') && request.method() === 'POST'
    );
    await saveButton(page).click();
    const body = (await upload).postData() ?? '';

    expect(body).toContain('name="file"; filename="estado-cuenta.pdf"');
    expect(body).toContain('%PDF-1.4 contenido de prueba');
    expect(body).toContain('name="financial"');
    expect(body).toContain('bcp');
    expect(body).toContain('name="password"');
    expect(body).toContain('clave-del-pdf');
  });

  test('closes the dialog and reloads the list once the upload lands', async ({ page }) => {
    await openImports(page);
    await stub(page, '/imports', { ok: true });
    await page.getByRole('button', { name: 'Importar PDF' }).click();

    await pickBank(page);
    await page.locator('#pdfFile').setInputFiles(statement());
    await saveButton(page).click();

    await expect(page.getByText('Importacion exitosa')).toBeVisible();
    await expect(page.locator('#pdfFile')).toBeHidden();
  });

  test('keeps the dialog open so the user can retry when the upload fails', async ({ page }) => {
    await openImports(page);
    await page.getByRole('button', { name: 'Importar PDF' }).click();
    await stub(page, '/imports', { message: 'PDF ilegible' }, 500);

    await pickBank(page);
    await page.locator('#pdfFile').setInputFiles(statement());
    await saveButton(page).click();

    await expect(page.getByText('Error en la importacion')).toBeVisible();
    await expect(page.locator('#pdfFile')).toBeVisible();
  });
});

test.describe('importing a Yape report', () => {
  test('uploads to its own endpoint, not the bank one', async ({ page }) => {
    await openImports(page);
    await stub(page, '/import-yape', { ok: true });
    await page.getByRole('button', { name: 'Importar Yape' }).click();

    await page.locator('#yapeFile').setInputFiles({
      name: 'yape-agosto.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('fecha,monto\n2026-08-01,42.50')
    });

    const upload = page.waitForRequest(
      (request) => request.url().includes('/api/import-yape') && request.method() === 'POST'
    );
    await saveButton(page).click();
    const body = (await upload).postData() ?? '';

    expect(body).toContain('filename="yape-agosto.csv"');
    expect(body).toContain('2026-08-01,42.50');
  });

  test('refuses to upload with no file chosen', async ({ page }) => {
    await openImports(page);
    await page.getByRole('button', { name: 'Importar Yape' }).click();

    await saveButton(page).click();

    await expect(page.getByText('El archivo es obligatorio')).toBeVisible();
  });
});

test.describe('downloading an import back', () => {
  test('hands the file to the browser under its original name', async ({ page }) => {
    await openImports(page, [IMPORT_ROW]);
    await page.route('**/api/imports/9/download', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        body: '%PDF-1.4 descargado'
      })
    );

    const download = page.waitForEvent('download');
    await page.getByRole('row').last().getByRole('button').first().click();

    expect((await download).suggestedFilename()).toBe('estado-agosto.pdf');
  });
});

/**
 * `failed` es el valor real del enum. La vista pintaba `error` y `canceled`,
 * que el backend nunca emite, asi que la unica importacion que urge mirar era
 * la unica sin color.
 */
const FAILED_ROW = {
  id: 10,
  name: 'estado-julio.pdf',
  extension: 'pdf',
  financial_entity: 'BBVA',
  payment_service: null,
  status: 'failed',
  status_label: 'Fallido',
  created_at: '2026-07-01'
};

test.describe('the imports screen on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('shows a list of rows instead of a five column table', async ({ page }) => {
    await openImports(page, [IMPORT_ROW]);

    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Descargar estado-agosto.pdf' })).toBeVisible();
  });

  test('keeps the row inside the screen instead of behind a sideways scroll', async ({ page }) => {
    await openImports(page, [IMPORT_ROW]);

    const box = await page.getByRole('button', { name: 'Descargar estado-agosto.pdf' }).boundingBox();

    expect(box).not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(360);
  });

  test('shows the status of every import', async ({ page }) => {
    await openImports(page, [IMPORT_ROW, FAILED_ROW]);

    await expect(page.getByText('Completado')).toBeVisible();
    await expect(page.getByText('Fallido')).toBeVisible();
  });

  test('says so when there is nothing imported yet', async ({ page }) => {
    await openImports(page, []);

    await expect(page.getByText('No hay datos disponibles.')).toBeVisible();
  });
});

test.describe('the import status colour', () => {
  test('marks a failed import red rather than leaving it uncoloured', async ({ page }) => {
    await openImports(page, [FAILED_ROW]);

    const badge = page.getByText('Fallido');
    await expect(badge).toBeVisible();

    // Rojo de verdad, medido: `color` distinto del gris por defecto y con el
    // canal rojo dominante.
    const colour = await badge.evaluate((node) => getComputedStyle(node as Element).color);
    const [r, g, b] = colour.match(/\d+/g)!.map(Number);

    expect(r).toBeGreaterThan(g + 40);
    expect(r).toBeGreaterThan(b + 40);
  });
});
