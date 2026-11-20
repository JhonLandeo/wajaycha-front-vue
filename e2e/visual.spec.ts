import { test, expect, type Page } from '@playwright/test';
import { signIn } from './support/api';
import { stubEverySection } from './support/sections';

/**
 * Red visual del refactor.
 *
 * No comprueba comportamiento: congela la apariencia de cada pantalla con datos
 * vacíos para que un cambio de tokens, de primitiva o de layout se vea como un
 * diff y no como una sorpresa en producción. La suite funcional vive aparte
 * (`--project=chromium`); esta corre con `npm run test:visual`.
 *
 * Todo lo variable se fija: hora, tema, viewport, fuentes y animaciones.
 */

const THEME_KEY = 'wajaycha-theme';

type Theme = 'light' | 'dark';

const seedTheme = (page: Page, theme: Theme) =>
  page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    [THEME_KEY, theme],
  );

async function prepare(page: Page, scheme: Theme) {
  await page.clock.setFixedTime(new Date('2026-01-15T12:00:00-05:00'));
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
  await signIn(page);
  await stubEverySection(page);
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  // ECharts anima en canvas, donde `animations: 'disabled'` no llega.
  await page.waitForTimeout(600);
}

const expectScreenshot = (page: Page, name: string) =>
  expect(page).toHaveScreenshot(name, {
    animations: 'disabled',
    caret: 'hide',
    // Un botón de 80x40 son 3.200 px: con el 1% del viewport (10.240 px) un
    // cambio de color localizado pasaba inadvertido. 400 px absorbe el
    // antialiasing del runner (158–202 px medidos en CI) y sigue viendo una
    // primitiva cambiada.
    maxDiffPixels: 400,
    threshold: 0.2,
  });

const SCREENS = [
  ['dashboard', '/dashboard'],
  ['transaction', '/transaction'],
  ['category', '/category'],
  ['pareto', '/pareto'],
  ['income', '/income'],
  ['import', '/import'],
  ['telegram', '/telegram'],
  ['duplicates', '/duplicates'],
  ['shopping', '/shopping'],
] as const;

test.describe('desktop · claro', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await prepare(page, 'light');
    await seedTheme(page, 'light');
  });

  for (const [name, path] of SCREENS) {
    test(`${name}`, async ({ page }) => {
      await open(page, path);
      await expectScreenshot(page, `desktop-light-${name}.png`);
    });
  }
});

test.describe('desktop · oscuro', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await prepare(page, 'dark');
    await seedTheme(page, 'dark');
  });

  for (const [name, path] of [
    ['dashboard', '/dashboard'],
    ['transaction', '/transaction'],
  ] as const) {
    test(`${name}`, async ({ page }) => {
      await open(page, path);
      await expectScreenshot(page, `desktop-dark-${name}.png`);
    });
  }
});

test.describe('móvil · claro', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await prepare(page, 'light');
    await seedTheme(page, 'light');
  });

  for (const [name, path] of [
    ['dashboard', '/dashboard'],
    ['transaction', '/transaction'],
  ] as const) {
    test(`${name}`, async ({ page }) => {
      await open(page, path);
      await expectScreenshot(page, `mobile-light-${name}.png`);
    });
  }
});
