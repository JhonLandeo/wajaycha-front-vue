import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';

/**
 * El backend real. Aquí no hay dobles: cada helper habla con la API de verdad,
 * y por eso la sesión que se inyecta en el navegador es un JWT real.
 */
export const API_URL = process.env.ACCEPTANCE_API_URL ?? 'http://localhost:8080/api';

export interface Session {
  token: string;
  user: { id: number; name: string; email: string };
}

export const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/json',
});

let counter = 0;
const uniqueEmail = (): string =>
  `acceptance+${Date.now()}-${process.pid}-${counter++}@wajaycha.test`;

/**
 * Lee el cuerpo una sola vez (Playwright no permite `text()` y `json()` sobre
 * la misma respuesta) y falla con el status y el cuerpo reales si no es 2xx.
 */
export async function readJson<T>(res: APIResponse): Promise<T> {
  const text = await res.text();
  expect(res.ok(), `HTTP ${res.status()} -> ${text}`).toBeTruthy();
  return (text ? JSON.parse(text) : {}) as T;
}

/** Crea una cuenta nueva por test; el email único es el aislamiento. */
export async function registerUser(request: APIRequestContext): Promise<Session> {
  const res = await request.post(`${API_URL}/register`, {
    data: {
      name: 'Aceptación',
      last_name: 'Shopping',
      email: uniqueEmail(),
      whatsapp_phone: null,
      password: 'hunter2secreto',
      password_confirmation: 'hunter2secreto',
    },
  });

  return readJson<Session>(res);
}
