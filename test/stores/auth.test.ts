import { describe, it, expect, beforeEach } from 'vitest';
import { createApp, nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import { useAuthStore } from '@/stores/auth';
import type { ILogin } from '@/repositories/interfaces/ILogin';

const session = { token: 'abc123', user: { id: 1, name: 'Jhon' } } as unknown as ILogin;

/** Mirrors how main.ts wires Pinia, so persistence behaves as it does in the app. */
const activatePersistedPinia = () => {
  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);
  createApp({}).use(pinia);
  setActivePinia(pinia);
};

describe('auth store', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('starts with no session', () => {
    expect(useAuthStore().auth).toBeNull();
  });

  it('keeps the session handed to it', () => {
    const store = useAuthStore();

    store.setAuth(session);

    expect(store.auth).toEqual(session);
  });

  it('clears the session on logout', () => {
    const store = useAuthStore();
    store.setAuth(session);

    store.setAuth(null);

    expect(store.auth).toBeNull();
  });

  it('survives a reload by persisting the session', async () => {
    activatePersistedPinia();
    useAuthStore().setAuth(session);
    // The plugin writes to storage on the next tick, not on assignment.
    await nextTick();

    // A reload is a fresh Pinia reading back from storage.
    activatePersistedPinia();

    expect(useAuthStore().auth).toEqual(session);
  });

  it('does not leave the session behind after logout', async () => {
    activatePersistedPinia();
    const store = useAuthStore();
    store.setAuth(session);
    await nextTick();

    store.setAuth(null);
    await nextTick();
    activatePersistedPinia();

    expect(useAuthStore().auth).toBeNull();
  });
});
