import { test, expect, type Page } from '@playwright/test';
import { refuseUndeclaredCalls, signIn, stubEmptyDashboard } from './support/api';

/**
 * Claro y oscuro, medidos en un navegador de verdad.
 *
 * Nada de esto es visible para jsdom: `prefers-color-scheme`, el color que
 * termina pintando el `body` y el instante en que se aplica la clase son todos
 * cosas que necesitan un motor.
 *
 * Lo que se protege acá tiene historia. Antes de este trabajo,
 * `tailwind.config.js` no declaraba `darkMode`, asi que Tailwind usaba 'media':
 * las ~200 clases `dark:` del proyecto seguian al sistema operativo mientras
 * cinco graficos de ECharts observaban una clase `dark` que nadie ponia nunca.
 * El resultado era media pantalla en cada modo.
 */

const THEME_KEY = 'wajaycha-theme';

const seedTheme = (page: Page, value: string) =>
  page.addInitScript(([key, v]) => {
    window.localStorage.setItem(key, v);
  }, [THEME_KEY, value]);

const rootIsDark = (page: Page) =>
  page.evaluate(() => document.documentElement.classList.contains('dark'));

const bodyBackground = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

test.describe('resolving the theme', () => {
  test('follows the operating system when nobody chose anything', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });

    await page.goto('/login');

    expect(await rootIsDark(page)).toBe(true);
    // El `body` tenia `background: #F8F8F8` clavado: se quedaba claro detras de
    // unas tarjetas oscuras.
    expect(await bodyBackground(page)).toBe('rgb(23, 23, 23)');
  });

  test('an explicit choice beats the operating system', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await seedTheme(page, 'light');

    await page.goto('/login');

    expect(await rootIsDark(page)).toBe(false);
    expect(await bodyBackground(page)).toBe('rgb(248, 248, 248)');
  });

  test('paints dark before Vue mounts, so there is no white flash', async ({ page }) => {
    await seedTheme(page, 'dark');

    // Se bloquea el bundle entero. Vue no puede montar, asi que si la clase
    // igual esta puesta, la puso el script en linea de `index.html` — que es
    // exactamente lo que hay que probar. Esperar a `domcontentloaded` no sirve:
    // el modulo ya corrio para entonces y el test pasaria aunque la clase la
    // pusiera el store de Pinia, o sea aunque el parpadeo existiera.
    await page.route('**/assets/*.js', (route) => route.abort());

    await page.goto('/login');

    expect(await page.locator('#app').innerHTML()).toBe('');
    expect(await rootIsDark(page)).toBe(true);
    expect(await bodyBackground(page)).toBe('rgb(23, 23, 23)');
  });
});

test.describe('choosing the theme', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
    await stubEmptyDashboard(page);
  });

  test('the sidebar control switches the theme and the choice survives a reload', async ({ page }) => {
    await page.goto('/dashboard');
    expect(await rootIsDark(page)).toBe(false);

    await page.getByRole('radio', { name: 'Tema oscuro' }).check();

    expect(await rootIsDark(page)).toBe(true);
    // `expect.poll` y no una lectura suelta: `base.css` le pone al body una
    // transicion de 0.5s al color de fondo, asi que medir apenas cambia la clase
    // devuelve un gris a mitad de camino.
    await expect.poll(() => bodyBackground(page)).toBe('rgb(23, 23, 23)');

    await page.reload();

    expect(await rootIsDark(page)).toBe(true);
  });

  test('offers the three states, and system is one of them', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await seedTheme(page, 'light');
    await page.goto('/dashboard');
    expect(await rootIsDark(page)).toBe(false);

    // Soltar la eleccion no es "apagar el modo oscuro": es devolverle el mando
    // al sistema operativo, que en este test dice oscuro.
    await page.getByRole('radio', { name: 'Seguir al sistema' }).check();

    expect(await rootIsDark(page)).toBe(true);
  });
});
