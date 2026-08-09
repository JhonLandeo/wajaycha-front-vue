import { beforeAll, afterEach, afterAll } from 'vitest';
import { server } from './server';

// `onUnhandledRequest: 'error'` is the point of this layer: a repository that
// starts calling an endpoint nobody declared fails the suite instead of quietly
// hitting the network.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
