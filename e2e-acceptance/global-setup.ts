import { request } from '@playwright/test';

/**
 * Doctor: una comprobación de solo lectura que responde "¿esta instancia
 * merece ser manejada?". Falla antes de gastar un viaje si el stack no está
 * arriba o si el front no puede alcanzar al backend real.
 */
export default async function globalSetup() {
  const apiRoot = (process.env.ACCEPTANCE_API_URL ?? 'http://localhost:8080/api').replace(/\/api$/, '');
  const frontUrl = process.env.ACCEPTANCE_BASE_URL ?? 'http://localhost:5174';

  // Esta suite escribe usuarios, categorías y transacciones reales. Correrla por
  // accidente contra un entorno compartido sería un incidente, no un test rojo.
  const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
  const hostOf = (url: string): string => {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  };
  const frontHost = hostOf(frontUrl);
  const apiHost = hostOf(apiRoot);
  if (
    (!LOCAL_HOSTS.has(frontHost) || !LOCAL_HOSTS.has(apiHost)) &&
    process.env.ACCEPTANCE_ALLOW_REMOTE !== '1'
  ) {
    throw new Error(
      `La aceptación escribe datos reales y solo corre contra un stack local ` +
        `(front=${frontHost || '?'}, api=${apiHost || '?'}). Si de verdad apuntas ` +
        `a un entorno remoto, define ACCEPTANCE_ALLOW_REMOTE=1.`,
    );
  }

  const context = await request.newContext();
  try {
    const health = await context.get(`${apiRoot}/up`);
    if (!health.ok()) {
      throw new Error(
        `Backend no responde en ${apiRoot}/up (HTTP ${health.status()}). ` +
          'Levanta el stack con: HOST_UID=$(id -u) HOST_GID=$(id -g) docker compose up -d',
      );
    }

    const shell = await context.get(frontUrl);
    if (!shell.ok()) {
      throw new Error(`Frontend no responde en ${frontUrl} (HTTP ${shell.status()}).`);
    }
  } finally {
    await context.dispose();
  }
}
