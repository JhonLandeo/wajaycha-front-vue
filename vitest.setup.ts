import * as matchers from '@testing-library/jest-dom/matchers';
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/vue';

expect.extend(matchers);

// Testing Library only auto-cleans when Vitest runs with `globals: true`, which
// this project does not. Without this, every render stays in document.body and
// `screen` queries start matching leftovers from earlier tests.
afterEach(cleanup);
