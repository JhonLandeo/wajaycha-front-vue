import { test, expect } from '@playwright/test';
import {
  SESSION,
  refuseUndeclaredCalls,
  signIn,
  stub,
  stubEmptyDashboard
} from './support/api';

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

test.describe('reaching the app', () => {
  test('sends an unauthenticated visitor to the login page', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
  });

  test('sends an unauthenticated visitor away from a private route', async ({ page }) => {
    await page.goto('/transaction');

    await expect(page).toHaveURL(/\/login$/);
  });

  test('sends an already authenticated visitor straight to the dashboard', async ({ page }) => {
    await signIn(page);
    await stubEmptyDashboard(page);

    await page.goto('/login');

    await expect(page).toHaveURL(/\/dashboard$/);
  });
});

test.describe('signing in', () => {
  test('refuses to submit an empty form', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page.getByText('El email es obligatorio')).toBeVisible();
    await expect(page.getByText('La contraseña es obligatoria')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('rejects an address that is not an email', async ({ page }) => {
    await page.goto('/login');

        // `exact` porque `getByLabel` empareja por substring: el ojo de ver la
    // contraseña anuncia "Mostrar u ocultar la contraseña", que también
    // contiene la palabra. La etiqueta del botón se queda como está — un lector
    // de pantalla necesita saber QUÉ alterna, y recortarla para que el test sea
    // más fácil de escribir es resolver el problema al revés.
    await page.getByLabel('Email').fill('esto-no-es-un-email');
    await page.getByLabel('Contraseña', { exact: true }).fill('cualquier-cosa');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page.getByText('Formato de email inválido')).toBeVisible();
  });

  test('keeps the user on the login page when the credentials are rejected', async ({ page }) => {
    await stub(page, '/login', { message: 'Unauthorized' }, 401);
    await page.goto('/login');

    await page.getByLabel('Email').fill('nobody@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('definitely-not-the-password');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page.getByText('Credenciales incorrectas')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('sends a user with valid credentials to the dashboard', async ({ page }) => {
    await stub(page, '/login', SESSION);
    await stubEmptyDashboard(page);
    await page.goto('/login');

    await page.getByLabel('Email').fill('jhon@wajaycha.pe');
    await page.getByLabel('Contraseña', { exact: true }).fill('hunter2');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('sends exactly the credentials the user typed', async ({ page }) => {
    await stub(page, '/login', SESSION);
    await stubEmptyDashboard(page);
    await page.goto('/login');

    const submitted = page.waitForRequest(
      (request) => request.url().includes('/api/login') && request.method() === 'POST'
    );

    await page.getByLabel('Email').fill('jhon@wajaycha.pe');
    await page.getByLabel('Contraseña', { exact: true }).fill('hunter2');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    expect((await submitted).postDataJSON()).toEqual({
      email: 'jhon@wajaycha.pe',
      password: 'hunter2'
    });
  });

  test('keeps the password hidden until the user asks to see it', async ({ page }) => {
    await page.goto('/login');
    const password = page.getByLabel('Contraseña', { exact: true });

    await expect(password).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Mostrar u ocultar la contraseña' }).click();

    await expect(password).toHaveAttribute('type', 'text');
  });
});

test.describe('staying signed in', () => {
  test('survives a full page reload', async ({ page }) => {
    await stub(page, '/login', SESSION);
    await stubEmptyDashboard(page);
    await page.goto('/login');

    await page.getByLabel('Email').fill('jhon@wajaycha.pe');
    await page.getByLabel('Contraseña', { exact: true }).fill('hunter2');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.reload();

    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('carries the token on every call it makes afterwards', async ({ page }) => {
    await signIn(page);
    await stubEmptyDashboard(page);

    const [request] = await Promise.all([
      page.waitForRequest((r) => r.url().includes('/api/kpi-data')),
      page.goto('/dashboard')
    ]);

    expect(request.headers()['authorization']).toBe(`Bearer ${SESSION.token}`);
  });
});

test.describe('signing out', () => {
  test('returns to the login page and forgets the session', async ({ page }) => {
    await signIn(page);
    await stubEmptyDashboard(page);
    await stub(page, '/logout', { ok: true });
    await page.goto('/dashboard');

    await page.getByRole('complementary').hover();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();

    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => window.localStorage.getItem('token'))).toBeNull();
  });

  // The local session must die even if the API cannot be reached — otherwise a
  // user who clicked "log out" walks away from a shared screen still signed in.
  test('forgets the session even when the API refuses the logout', async ({ page }) => {
    await signIn(page);
    await stubEmptyDashboard(page);
    await stub(page, '/logout', { message: 'boom' }, 500);
    await page.goto('/dashboard');

    await page.getByRole('complementary').hover();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();

    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => window.localStorage.getItem('token'))).toBeNull();
  });
});
