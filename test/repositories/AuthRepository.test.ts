import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { createPinia, setActivePinia } from 'pinia';
import { server, API } from '../msw/server';
import AuthRepository from '@/repositories/AuthRepository';
import { useAuthStore } from '@/stores/auth';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const session = { token: 'jwt-abc-123', user: { id: 1, name: 'Jhon' } };

describe('AuthRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    setActivePinia(createPinia());
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('login', () => {
    it('posts the credentials to /login', async () => {
      let body: unknown;
      server.use(
        http.post(`${API}/login`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(session);
        })
      );

      await AuthRepository.login('jhon@wajaycha.pe', 'hunter2');

      expect(body).toEqual({ email: 'jhon@wajaycha.pe', password: 'hunter2' });
    });

    it('stores the token and the session on success', async () => {
      server.use(http.post(`${API}/login`, () => HttpResponse.json(session)));

      const ok = await AuthRepository.login('jhon@wajaycha.pe', 'hunter2');

      expect(ok).toBe(true);
      expect(localStorage.getItem('token')).toBe('jwt-abc-123');
      expect(useAuthStore().auth).toEqual(session);
    });

    it('stores nothing when the API answers without a token', async () => {
      server.use(http.post(`${API}/login`, () => HttpResponse.json({ user: { id: 1 } })));

      const ok = await AuthRepository.login('jhon@wajaycha.pe', 'wrong');

      expect(ok).toBe(false);
      expect(localStorage.getItem('token')).toBeNull();
      expect(useAuthStore().auth).toBeNull();
    });

    it('propagates a rejected login instead of reporting success', async () => {
      server.use(http.post(`${API}/login`, () => HttpResponse.json({}, { status: 401 })));

      await expect(AuthRepository.login('jhon@wajaycha.pe', 'wrong')).rejects.toThrow();

      expect(localStorage.getItem('token')).toBeNull();
      expect(useAuthStore().auth).toBeNull();
    });
  });

  describe('loginWithGoogle', () => {
    it('posts the Google credential to /auth/google', async () => {
      let body: unknown;
      server.use(
        http.post(`${API}/auth/google`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(session);
        })
      );

      await AuthRepository.loginWithGoogle('id-token-de-google');

      expect(body).toEqual({ credential: 'id-token-de-google' });
    });

    it('leaves the same session behind as a password login', async () => {
      // El resto de la aplicación no debe poder distinguir por dónde entró
      // alguien: un solo token, en un solo lugar.
      server.use(http.post(`${API}/auth/google`, () => HttpResponse.json(session)));

      const ok = await AuthRepository.loginWithGoogle('id-token-de-google');

      expect(ok).toBe(true);
      expect(localStorage.getItem('token')).toBe('jwt-abc-123');
      expect(useAuthStore().auth).toEqual(session);
    });

    it('stores nothing when the API answers without a token', async () => {
      server.use(http.post(`${API}/auth/google`, () => HttpResponse.json({ user: { id: 1 } })));

      const ok = await AuthRepository.loginWithGoogle('id-token-de-google');

      expect(ok).toBe(false);
      expect(localStorage.getItem('token')).toBeNull();
      expect(useAuthStore().auth).toBeNull();
    });

    it('propagates a rejected credential instead of reporting success', async () => {
      server.use(http.post(`${API}/auth/google`, () => HttpResponse.json({}, { status: 401 })));

      await expect(AuthRepository.loginWithGoogle('forjado')).rejects.toThrow();

      expect(localStorage.getItem('token')).toBeNull();
      expect(useAuthStore().auth).toBeNull();
    });
  });

  describe('signUpUser', () => {
    it('posts every registration field, including the optional phone', async () => {
      let body: Record<string, unknown> = {};
      server.use(
        http.post(`${API}/register`, async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(session);
        })
      );

      await AuthRepository.signUpUser(
        'jhon@wajaycha.pe',
        'hunter2',
        'Jhon',
        'hunter2',
        'Landeo',
        '+51999888777'
      );

      expect(body).toEqual({
        email: 'jhon@wajaycha.pe',
        password: 'hunter2',
        name: 'Jhon',
        last_name: 'Landeo',
        password_confirmation: 'hunter2',
        whatsapp_phone: '+51999888777'
      });
    });

    it('signs the user in straight after registering', async () => {
      server.use(http.post(`${API}/register`, () => HttpResponse.json(session)));

      const ok = await AuthRepository.signUpUser('a@b.pe', 'p', 'A', 'p', 'B');

      expect(ok).toBe(true);
      expect(localStorage.getItem('token')).toBe('jwt-abc-123');
      expect(useAuthStore().auth).toEqual(session);
    });
  });

  describe('logout', () => {
    const signedIn = () => {
      localStorage.setItem('token', 'jwt-abc-123');
      useAuthStore().setAuth(session as never);
    };

    it('clears the token and the session after telling the API', async () => {
      server.use(http.post(`${API}/logout`, () => HttpResponse.json({ ok: true })));
      signedIn();

      await AuthRepository.logout();

      expect(localStorage.getItem('token')).toBeNull();
      expect(useAuthStore().auth).toBeNull();
    });

    // This is the security-relevant one. If the network is down or the API
    // errors, the local session must still be destroyed — otherwise a user who
    // clicked "log out" walks away from a shared screen still authenticated.
    it('clears the local session even when the API call fails', async () => {
      server.use(http.post(`${API}/logout`, () => HttpResponse.json({}, { status: 500 })));
      signedIn();

      await expect(AuthRepository.logout()).resolves.toBe(true);

      expect(localStorage.getItem('token')).toBeNull();
      expect(useAuthStore().auth).toBeNull();
    });

    it('clears the local session even when the request never lands', async () => {
      server.use(http.post(`${API}/logout`, () => HttpResponse.error()));
      signedIn();

      await expect(AuthRepository.logout()).resolves.toBe(true);

      expect(localStorage.getItem('token')).toBeNull();
      expect(useAuthStore().auth).toBeNull();
    });
  });

  describe('isAuthenticated', () => {
    it('is false with no stored token', () => {
      expect(AuthRepository.isAuthenticated()).toBe(false);
    });

    it('is true once a token is stored', () => {
      localStorage.setItem('token', 'jwt-abc-123');

      expect(AuthRepository.isAuthenticated()).toBe(true);
    });

    it('is false for an empty token rather than trusting its presence', () => {
      localStorage.setItem('token', '');

      expect(AuthRepository.isAuthenticated()).toBe(false);
    });
  });
});
