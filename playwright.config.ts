import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,

  // A `.only` left behind turns a green pipeline into a lie about what ran.
  forbidOnly: !!process.env.CI,

  // Retries belong in CI, where a flake costs a rerun of the whole pipeline.
  // Locally a flake should be seen, not smoothed over.
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    // El producto es para Perú y la aplicación arma fechas en el calendario
    // local del navegador para después formatearlas en `America/Lima`. Sin
    // fijar esto, un runner en UTC convierte `2026-11-10` en
    // `2026-11-09 19:00` de Lima y la pantalla Hoy muestra el día anterior.
    // La suite de Vitest ya fija `TZ`; esto es la mitad del navegador de la
    // misma garantía.
    timezoneId: 'America/Lima',
    // Kept only for runs that actually failed, so the artefacts stay small but a
    // CI failure is still debuggable without reproducing it locally.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },

  // La suite funcional y la red visual no comparten proyecto: una corrida
  // normal no paga el costo ni la fragilidad de las capturas, y actualizar
  // snapshots exige un comando explícito (`npm run test:visual:update`).
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: /visual\.spec\.ts/
    },
    {
      name: 'visual',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /visual\.spec\.ts/
    }
  ],

  webServer: {
    // The suite runs against a production build, not the dev server: that is what
    // ships, and it is where a broken build or a bad env substitution shows up.
    command: `npm run build-only && npm run preview -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    // `false` a propósito: con `reuseExistingServer` un `vite preview` viejo
    // sobrevive a una corrida y la siguiente mide un build anterior. Las
    // capturas visuales pasaban verdes contra código que ya no existía. El
    // costo es recompilar en cada corrida; el precio de lo contrario es una
    // red que miente.
    reuseExistingServer: false,
    timeout: 180_000,
    // Points the built bundle at this same origin, so `page.route` can intercept
    // every call and no test can ever reach a real environment. Verified to win
    // over the committed .env, which is never read by this suite.
    env: { VITE_APP_BACKEND_URL: `${BASE_URL}/api` }
  }
});
