import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import apiClient from '@/axiosConfig';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));

/** Captures the request the backend would actually receive. */
const captureRequest = () => {
  const seen: { authorization: string | null; accept: string | null }[] = [];
  server.use(
    http.get(`${API}/ping`, ({ request }) => {
      seen.push({
        authorization: request.headers.get('authorization'),
        accept: request.headers.get('accept')
      });
      return HttpResponse.json({ ok: true });
    })
  );
  return seen;
};

const respondWith = (status: number, body: unknown = {}) => {
  server.use(http.get(`${API}/ping`, () => HttpResponse.json(body, { status })));
};

describe('apiClient request interceptor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends no Authorization header when there is no session', async () => {
    const seen = captureRequest();

    await apiClient.get('/ping');

    expect(seen[0].authorization).toBeNull();
  });

  it('injects the stored token as a Bearer credential', async () => {
    localStorage.setItem('token', 'jwt-abc-123');
    const seen = captureRequest();

    await apiClient.get('/ping');

    expect(seen[0].authorization).toBe('Bearer jwt-abc-123');
  });

  it('reads the token on every request, not once at module load', async () => {
    // This is the whole reason the token lives in an interceptor instead of in
    // the static headers: logging in mid-session must take effect immediately.
    const seen = captureRequest();
    await apiClient.get('/ping');

    localStorage.setItem('token', 'issued-after-boot');
    await apiClient.get('/ping');

    expect(seen[0].authorization).toBeNull();
    expect(seen[1].authorization).toBe('Bearer issued-after-boot');
  });

  it('asks the API for JSON', async () => {
    const seen = captureRequest();

    await apiClient.get('/ping');

    expect(seen[0].accept).toContain('application/json');
  });
});

describe('apiClient response interceptor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes a successful response through untouched', async () => {
    server.use(http.get(`${API}/ping`, () => HttpResponse.json({ value: 42 })));

    const response = await apiClient.get('/ping');

    expect(response.data).toEqual({ value: 42 });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('reports invalid credentials on 401', async () => {
    respondWith(401);

    await expect(apiClient.get('/ping')).rejects.toThrow();

    expect(toast.error).toHaveBeenCalledWith('Credenciales incorrectas');
  });

  it('reports invalid credentials on 403', async () => {
    respondWith(403);

    await expect(apiClient.get('/ping')).rejects.toThrow();

    expect(toast.error).toHaveBeenCalledWith('Credenciales incorrectas');
  });

  it('surfaces the validation message the API sent on 422', async () => {
    respondWith(422, { message: 'El archivo ya fue importado' });

    await expect(apiClient.get('/ping')).rejects.toThrow();

    expect(toast.warning).toHaveBeenCalledWith('El archivo ya fue importado');
  });

  it('hides server internals behind a generic message on 500', async () => {
    respondWith(500, { message: 'SQLSTATE[23503] foreign key violation' });

    await expect(apiClient.get('/ping')).rejects.toThrow();

    expect(toast.error).toHaveBeenCalledWith('Error interno del servidor');
    expect(toast.error).not.toHaveBeenCalledWith(
      expect.stringContaining('SQLSTATE')
    );
  });

  it('does not toast for a status it has no message for', async () => {
    respondWith(404);

    await expect(apiClient.get('/ping')).rejects.toThrow();

    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
  });

  // The `ECONNABORTED` branch of the interceptor stays uncovered on purpose:
  // MSW's XHR bridge resolves the request regardless of the axios timeout, so a
  // hung request cannot be simulated here. What IS reachable is the sibling
  // case — a request that fails with no response at all.
  it('stays silent when the request fails with no response to classify', async () => {
    server.use(http.get(`${API}/ping`, () => HttpResponse.error()));

    // No status means nothing to translate into a message; the caller decides
    // what the user sees.
    await expect(apiClient.get('/ping')).rejects.toThrow();

    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
  });

  it('always rejects so callers can still handle the failure', async () => {
    respondWith(401);

    // A notified error is still an error: the interceptor must never resolve.
    await expect(apiClient.get('/ping')).rejects.toMatchObject({
      response: { status: 401 }
    });
  });
});
