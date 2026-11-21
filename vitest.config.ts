import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./vitest.setup.ts', './test/msw/setup.ts'],
      // `.stryker-tmp` holds a full copy of the project while mutation testing
      // runs, and a crashed run leaves it behind. Without this, Vitest picks up
      // those stale duplicates and reports failures that no longer exist.
      exclude: [...configDefaults.exclude, 'e2e/**', 'e2e-acceptance/**', '.stryker-tmp/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),

      // Date and Intl output depends on the machine's timezone. Pinning it to the
      // market this product serves keeps those assertions identical on a laptop
      // and on CI. Peru has no DST, so the offset never shifts under the suite.
      env: {
        TZ: 'America/Lima',
        // The real backend URL lives in .env and stays out of the suite. MSW
        // answers this host, so a test can never reach a real environment.
        VITE_APP_BACKEND_URL: 'http://api.wajaycha.test'
      },

      coverage: {
        provider: 'v8',
        reporter: ['text', 'html'],
        reportsDirectory: './coverage',

        // The gate covers the logic layer only. Views and components are still
        // largely untested; folding them in now would set a floor so low the
        // gate would stop meaning anything. Add them here as they get covered.
        include: [
          'src/composables/**/*.ts',
          'src/stores/**/*.ts',
          'src/utils/**/*.{ts,js}',
          'src/repositories/**/*.ts',
          'src/axiosConfig.ts',
          'src/components/**/*.vue'
        ],

        // Type-only modules compile to nothing, so they can never be executed.
        // Counting them would drag the number down for no reachable reason.
        exclude: ['**/interfaces/**'],

        // Ratchet, not an aspiration: these sit just under what the suite covers
        // today, so the build fails on a regression rather than on ambition.
        // Raise them when real coverage rises — never lower them to go green.
        thresholds: {
          statements: 98,
          branches: 95,
          functions: 95,
          lines: 98,
          'src/components/**': {
            statements: 99,
            branches: 96,
            // Under the rest because a couple of teardown callbacks (the drawer's
            // unmount handler, the filter's theme observer) never run in jsdom.
            functions: 75,
            lines: 99
          },
          'src/repositories/**': {
            statements: 100,
            // Left under the measured 100 on purpose: this layer is almost
            // branch-free, so one new `if` would fail the build before anyone
            // had a chance to test it.
            branches: 95,
            functions: 100,
            lines: 100
          },
          'src/axiosConfig.ts': {
            statements: 95,
            branches: 90,
            functions: 100,
            lines: 95
          },
          'src/composables/**': {
            statements: 95,
            branches: 88,
            functions: 100,
            lines: 95
          },
          'src/stores/**': {
            statements: 100,
            branches: 100,
            functions: 100,
            lines: 100
          },
          'src/utils/**': {
            statements: 100,
            branches: 100,
            functions: 100,
            lines: 100
          }
        }
      }
    }
  })
)
