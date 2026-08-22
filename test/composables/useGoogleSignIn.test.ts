import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useGoogleSignIn, type GoogleSignInStatus } from '@/composables/useGoogleSignIn';

/**
 * El puente con Google Identity Services.
 *
 * Lo que se afirma acá no es que Google funcione — eso no lo controlamos — sino
 * que cada forma de NO funcionar termina en un estado distinto y visible. La
 * versión anterior de esta pantalla tenía cuatro botones sociales sin handler:
 * el fallo silencioso es exactamente el defecto que este archivo existe para
 * impedir que vuelva.
 */

const GSI_SRC = 'https://accounts.google.com/gsi/client';

const CLIENT_ID = '1234567890-test.apps.googleusercontent.com';

/** Deja `window.google` como lo deja el script una vez cargado. */
const installGoogle = () => {
    const initialize = vi.fn();
    const renderButton = vi.fn();
    window.google = { accounts: { id: { initialize, renderButton } } };
    return { initialize, renderButton };
};

/**
 * El script real nunca se descarga en jsdom, así que la etiqueta que inyecta el
 * composable se queda esperando para siempre. Esto la busca y dispara el evento
 * que el navegador dispararía.
 */
const settleScript = async (event: 'load' | 'error') => {
    await Promise.resolve();
    const script = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    expect(script).not.toBeNull();
    script?.dispatchEvent(new Event(event));
};

describe('useGoogleSignIn', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_GOOGLE_CLIENT_ID', CLIENT_ID);
        document.head.querySelectorAll(`script[src="${GSI_SRC}"]`).forEach((n) => n.remove());
        delete window.google;
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('dibuja el boton de Google en el host que se le pasa', async () => {
        const { initialize, renderButton } = installGoogle();
        const host = document.createElement('div');
        const { status, start } = useGoogleSignIn(vi.fn());

        const started = start(host);
        await settleScript('load');
        await started;

        expect(status.value).toBe<GoogleSignInStatus>('ready');
        expect(initialize).toHaveBeenCalledWith(
            expect.objectContaining({ client_id: CLIENT_ID })
        );
        expect(renderButton).toHaveBeenCalledWith(host, expect.any(Object));
    });

    it('entrega la credencial que Google devuelve', async () => {
        const { initialize } = installGoogle();
        const onCredential = vi.fn();
        const { start } = useGoogleSignIn(onCredential);

        const started = start(document.createElement('div'));
        await settleScript('load');
        await started;

        // Google llama al callback que le pasamos; esto es esa llamada.
        initialize.mock.calls[0][0].callback({ credential: 'id-token-de-google' });

        expect(onCredential).toHaveBeenCalledWith('id-token-de-google');
    });

    it('no llama al backend cuando Google responde sin credencial', async () => {
        // Pasa cuando la persona cierra el diálogo a mitad de camino. Mandar
        // `undefined` al backend serían 422 que nadie pidió.
        const { initialize } = installGoogle();
        const onCredential = vi.fn();
        const { start } = useGoogleSignIn(onCredential);

        const started = start(document.createElement('div'));
        await settleScript('load');
        await started;

        initialize.mock.calls[0][0].callback({});

        expect(onCredential).not.toHaveBeenCalled();
    });

    it('queda sin configurar y no inyecta nada si falta el client id', async () => {
        vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
        const { status, start } = useGoogleSignIn(vi.fn());

        await start(document.createElement('div'));

        expect(status.value).toBe<GoogleSignInStatus>('unconfigured');
        // Ni siquiera se pide el script: no hay nada que Google pueda hacer sin
        // saber para qué aplicación es.
        expect(document.querySelector(`script[src="${GSI_SRC}"]`)).toBeNull();
    });

    it('queda sin configurar si la variable no existe en el build', async () => {
        // Distinto de la cadena vacía: acá `import.meta.env` no trae la clave.
        // Es la misma forma del incidente del 2026-08-19 — un valor ausente que
        // nadie miró antes de usarlo.
        vi.stubEnv('VITE_GOOGLE_CLIENT_ID', undefined);
        const { status, start } = useGoogleSignIn(vi.fn());

        await start(document.createElement('div'));

        expect(status.value).toBe<GoogleSignInStatus>('unconfigured');
    });

    it('queda no disponible si el script no carga', async () => {
        const { status, start } = useGoogleSignIn(vi.fn());

        const started = start(document.createElement('div'));
        await settleScript('error');
        await started;

        expect(status.value).toBe<GoogleSignInStatus>('unavailable');
    });

    it('queda no disponible si el script carga pero Google no aparece', async () => {
        // Un bloqueador puede servir un 200 vacío: la etiqueta dispara `load` y
        // `window.google` nunca existe. Sin este caso el estado se quedaría en
        // `loading` para siempre y la pantalla mostraría un hueco.
        const { status, start } = useGoogleSignIn(vi.fn());

        const started = start(document.createElement('div'));
        await settleScript('load');
        await started;

        expect(status.value).toBe<GoogleSignInStatus>('unavailable');
    });

    it('reutiliza la etiqueta que ya esta en la pagina', async () => {
        installGoogle();
        const { start } = useGoogleSignIn(vi.fn());

        const first = start(document.createElement('div'));
        await settleScript('load');
        await first;

        // Segundo montaje del login en la misma sesión de SPA. Una etiqueta nueva
        // no volvería a disparar `onload` y la promesa quedaría colgada.
        await start(document.createElement('div'));

        expect(document.querySelectorAll(`script[src="${GSI_SRC}"]`)).toHaveLength(1);
    });
});
