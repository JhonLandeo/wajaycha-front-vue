import { createApp, type App } from 'vue';

/**
 * Runs a composable inside a real component instance.
 *
 * Composables that register lifecycle hooks (`onMounted`) or rely on an active
 * instance silently no-op when called bare in a test. Mounting them here keeps
 * that behaviour intact, and the returned `app` lets a test unmount to assert
 * cleanup.
 */
export function withSetup<T>(composable: () => T): [T, App] {
  let result!: T;

  const app = createApp({
    setup() {
      result = composable();
      return () => null;
    }
  });

  app.mount(document.createElement('div'));

  return [result, app];
}
