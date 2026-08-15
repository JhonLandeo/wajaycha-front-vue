import { setupServer } from 'msw/node';

/**
 * Must match VITE_APP_BACKEND_URL as injected by vitest.config.ts. The real
 * value lives in .env and is never read by the suite — tests assert the shape
 * of the request, not where it is pointed.
 */
export const API = 'http://api.wajaycha.test';

/** Handlers are registered per test with `server.use(...)`. */
export const server = setupServer();
