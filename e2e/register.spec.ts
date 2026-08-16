import { test, expect, type Page } from '@playwright/test';
import { SESSION, refuseUndeclaredCalls, stub, stubEmptyDashboard } from './support/api';

const submit = (page: Page) => page.getByRole('button', { name: 'Regístrate ahora' });

const fillForm = async (page: Page, over: Record<string, string> = {}) => {
  const values = {
    name: 'Jhon',
    lastName: 'Landeo',
    email: 'jhon@wajaycha.pe',
    whatsapp: '51987654321',
    password: 'hunter2secreto',
    confirmation: 'hunter2secreto',
    ...over
  };
  await page.getByLabel('Nombre *').fill(values.name);
  await page.getByLabel('Apellido *').fill(values.lastName);
  await page.getByLabel('Email *').fill(values.email);
  await page.getByLabel(/WhatsApp/).fill(values.whatsapp);
  await page.getByLabel('Contraseña *', { exact: true }).fill(values.password);
  await page.getByLabel(/Confirmar/).fill(values.confirmation);
};

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
  await page.goto('/register');
});

test.describe('the registration form', () => {
  test('asks for everything the account needs', async ({ page }) => {
    await expect(page.getByLabel('Nombre *')).toBeVisible();
    await expect(page.getByLabel('Apellido *')).toBeVisible();
    await expect(page.getByLabel('Email *')).toBeVisible();
    await expect(page.getByLabel(/WhatsApp/)).toBeVisible();
    await expect(page.getByLabel('Contraseña *', { exact: true })).toBeVisible();
    await expect(page.getByLabel(/Confirmar/)).toBeVisible();
  });

  test('offers a way back to signing in', async ({ page }) => {
    await page.getByRole('link', { name: /Iniciar/ }).click();

    await expect(page).toHaveURL(/\/login$/);
  });

  test('keeps both password fields hidden until asked', async ({ page }) => {
    await expect(page.getByLabel('Contraseña *', { exact: true })).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Mostrar u ocultar la contraseña' }).first().click();

    await expect(page.getByLabel('Contraseña *', { exact: true })).toHaveAttribute('type', 'text');
    // One flag drives both fields, so the confirmation reveals with it.
    await expect(page.getByLabel(/Confirmar/)).toHaveAttribute('type', 'text');
  });
});

test.describe('rejecting bad input', () => {
  test('refuses an empty form and says what is missing', async ({ page }) => {
    await submit(page).click();

    await expect(page.getByText('El nombre es obligatorio')).toBeVisible();
    await expect(page.getByText('El apellido es obligatorio')).toBeVisible();
    await expect(page.getByText('El email es obligatorio')).toBeVisible();
    await expect(page.getByText('La contraseña es obligatoria')).toBeVisible();
    await expect(page.getByText('Debe confirmar la contraseña')).toBeVisible();
  });

  test('rejects an address that is not an email', async ({ page }) => {
    await fillForm(page, { email: 'no-es-un-email' });

    await submit(page).click();

    await expect(page.getByText('Formato de email inválido')).toBeVisible();
  });

  test('demands a password long enough to be worth having', async ({ page }) => {
    await fillForm(page, { password: 'corta', confirmation: 'corta' });

    await submit(page).click();

    await expect(page.getByText('Debe tener al menos 8 caracteres')).toBeVisible();
  });

  test('catches a mistyped confirmation before the API does', async ({ page }) => {
    await fillForm(page, { confirmation: 'otra-cosa-distinta' });

    await submit(page).click();

    await expect(page.getByText('Las contraseñas no coinciden')).toBeVisible();
  });

  test('refuses a WhatsApp number with anything but digits', async ({ page }) => {
    await fillForm(page, { whatsapp: '+51 987-654-321' });

    await submit(page).click();

    await expect(page.getByText('Solo números')).toBeVisible();
  });

  test('never reaches the API while the form is invalid', async ({ page }) => {
    let called = false;
    await page.route('**/api/register*', (route) => {
      called = true;
      return route.fulfill({ status: 200, body: '{}' });
    });

    await submit(page).click();
    await expect(page.getByText('El nombre es obligatorio')).toBeVisible();

    expect(called).toBe(false);
  });
});

test.describe('creating the account', () => {
  test('sends every field under the name the API expects', async ({ page }) => {
    await stub(page, '/register', SESSION);
    await stubEmptyDashboard(page);
    await fillForm(page);

    const request = page.waitForRequest(
      (r) => r.url().includes('/api/register') && r.method() === 'POST'
    );
    await submit(page).click();

    expect((await request).postDataJSON()).toEqual({
      name: 'Jhon',
      last_name: 'Landeo',
      email: 'jhon@wajaycha.pe',
      whatsapp_phone: '51987654321',
      password: 'hunter2secreto',
      password_confirmation: 'hunter2secreto'
    });
  });

  test('signs the new user straight in', async ({ page }) => {
    await stub(page, '/register', SESSION);
    await stubEmptyDashboard(page);
    await fillForm(page);

    await submit(page).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    expect(await page.evaluate(() => window.localStorage.getItem('token'))).toBe(SESSION.token);
  });

  test('shows the field errors the API sent back', async ({ page }) => {
    await stub(page, '/register', { errors: { email: 'Ese email ya está registrado' } }, 422);
    await fillForm(page);

    await submit(page).click();

    await expect(page.getByText('Ese email ya está registrado')).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });
});
