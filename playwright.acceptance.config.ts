import { defineConfig, devices } from '@playwright/test';

/**
 * Suite de aceptación: el viaje real usuario → UI → API → PostgreSQL → UI.
 *
 * A diferencia de `playwright.config.ts`, aquí NO hay `page.route`: cada
 * request llega al backend de verdad. Por eso no hay `webServer` — se corre
 * contra el stack de `compose.yaml` ya levantado:
 *
 *   HOST_UID=$(id -u) HOST_GID=$(id -g) docker compose up -d
 *   cd wajaycha-front-vue && npm run test:acceptance
 *
 * Variables opcionales:
 *   ACCEPTANCE_BASE_URL  (default http://localhost:5174)
 *   ACCEPTANCE_API_URL   (default http://localhost:8080/api)
 *
 * Usa una base descartable: cada test crea su propio usuario (aislamiento por
 * usuario), pero los datos quedan. `docker compose down -v` los borra.
 */
const BASE_URL = process.env.ACCEPTANCE_BASE_URL ?? 'http://localhost:5174';

export default defineConfig({
  testDir: './e2e-acceptance',
  globalSetup: './e2e-acceptance/global-setup.ts',

  // Estado real y compartido: sin paralelismo entre viajes.
  fullyParallel: false,
  workers: 1,

  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 30_000,

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report-acceptance' }],
  ],

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'acceptance',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
