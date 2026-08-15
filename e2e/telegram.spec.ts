import { test, expect, type Page } from '@playwright/test';
import { refuseUndeclaredCalls, signIn, stub } from './support/api';

const DEEP_LINK = 'https://t.me/wajaycha_bot?start=b7f3c1a9d4e2';

/** The API mints a token 15 minutes ahead; the countdown reads that field. */
const linkExpiringIn = (minutes: number) => ({
  deep_link: DEEP_LINK,
  expires_at: new Date(Date.now() + minutes * 60_000).toISOString()
});

const generate = (page: Page) => page.getByRole('button', { name: 'Generar enlace' }).click();

/** The account this user is already reachable on. Empty is the common case. */
const identities = (page: Page, rows: Array<{ channel: string; linked_at: string }> = []) =>
  stub(page, '/channel-identities', { data: rows });

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
  await signIn(page);
  await identities(page);
});

test.describe('linking Telegram', () => {
  test('shows the deep link the API issued', async ({ page }) => {
    await stub(page, '/channel-link-token', linkExpiringIn(15));
    await page.goto('/telegram');

    await generate(page);

    await expect(page.getByText(DEEP_LINK)).toBeVisible();
  });

  test('offers a way into Telegram that carries the token', async ({ page }) => {
    await stub(page, '/channel-link-token', linkExpiringIn(15));
    await page.goto('/telegram');

    await generate(page);

    await expect(page.getByRole('link', { name: 'Abrir en Telegram' })).toHaveAttribute(
      'href',
      DEEP_LINK
    );
  });

  test('says how long the link has left, since an expired one looks identical', async ({
    page
  }) => {
    await stub(page, '/channel-link-token', linkExpiringIn(15));
    await page.goto('/telegram');

    await generate(page);

    await expect(page.getByText(/Vence en \d+:\d{2}/)).toBeVisible();
  });

  test('marks a link that arrived already expired instead of offering it', async ({ page }) => {
    await stub(page, '/channel-link-token', linkExpiringIn(0));
    await page.goto('/telegram');

    await generate(page);

    await expect(page.getByText('Vencido')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir en Telegram' })).toHaveCount(0);
  });

  test('tells the user when the link could not be minted', async ({ page }) => {
    await stub(page, '/channel-link-token', { message: 'Server Error' }, 500);
    await page.goto('/telegram');

    await generate(page);

    // Asserted by text, not by role: the axios interceptor toasts on a 500 too,
    // and a Vue Toastification body is itself a `role="alert"`.
    await expect(page.getByText('No pudimos generar tu enlace. Intenta de nuevo.')).toBeVisible();
  });
});

test.describe('an account that is already linked', () => {
  test('says so instead of offering the same first-time flow', async ({ page }) => {
    await identities(page, [{ channel: 'telegram', linked_at: '2026-08-01T12:00:00.000Z' }]);
    await page.goto('/telegram');

    await expect(page.getByText('Tu cuenta ya está vinculada')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Vincular otra cuenta' })).toBeVisible();
  });

  test('does not count a WhatsApp identity as a linked Telegram account', async ({ page }) => {
    await identities(page, [{ channel: 'whatsapp', linked_at: '2026-08-01T12:00:00.000Z' }]);
    await page.goto('/telegram');

    await expect(page.getByRole('button', { name: 'Generar enlace' })).toBeVisible();
    await expect(page.getByText('Tu cuenta ya está vinculada')).toHaveCount(0);
  });

  test('still lets the user mint a link when the check itself failed', async ({ page }) => {
    await stub(page, '/channel-identities', { message: 'Server Error' }, 500);
    await stub(page, '/channel-link-token', linkExpiringIn(15));
    await page.goto('/telegram');

    await expect(page.getByText('No pudimos comprobar si tu cuenta ya está vinculada.')).toBeVisible();

    await generate(page);

    await expect(page.getByText(DEEP_LINK)).toBeVisible();
  });

  test('picks up a link the user completed in Telegram, without a reload', async ({ page }) => {
    await stub(page, '/channel-link-token', linkExpiringIn(15));
    await page.goto('/telegram');
    await generate(page);

    // Telegram never calls back into this app, so the screen has to be able to ask.
    await identities(page, [{ channel: 'telegram', linked_at: '2026-08-09T12:00:00.000Z' }]);
    await page.getByRole('button', { name: 'Ya lo hice, comprobar' }).click();

    await expect(page.getByText('Tu cuenta ya está vinculada')).toBeVisible();
  });
});
