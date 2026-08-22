import { ref } from 'vue';

/**
 * Carga Google Identity Services y dibuja su botón oficial.
 *
 * **Por qué el botón lo dibuja Google y no nosotros.** `renderButton` monta un
 * iframe de Google dentro del `host` que se le pasa. Un `<button>` propio que
 * llame a `prompt()` parece más limpio y es más frágil: One Tap lo bloquean los
 * navegadores con cookies de terceros restringidas, y las reglas de marca de
 * Google piden su botón o uno que las cumpla al detalle. Acá el precio de
 * salirse del carril es que la gente no puede entrar.
 *
 * **Por qué hay un `status` y no un booleano.** Los tres modos de fallo son
 * distintos para quien mira la pantalla, y colapsarlos deja el peor mensaje
 * posible — un botón que no hace nada:
 *
 * - `unconfigured`: falta `VITE_GOOGLE_CLIENT_ID` en el build. No es un error de
 *   red ni del usuario; no hay nada que reintentar y no se dibuja botón.
 * - `unavailable`: el script no cargó, o cargó y `window.google` no apareció.
 *   Pasa con bloqueadores y con la red caída.
 * - `ready`: el botón está y funciona.
 *
 * El único que no aparece acá es el fallo del backend. Ese lo maneja quien
 * recibe la credencial, porque para entonces Google ya hizo su parte.
 */

const GSI_SRC = 'https://accounts.google.com/gsi/client';

export type GoogleSignInStatus = 'loading' | 'ready' | 'unconfigured' | 'unavailable';

interface GoogleCredentialResponse {
    credential?: string;
}

interface GoogleAccountsId {
    initialize(config: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
        cancel_on_tap_outside?: boolean;
    }): void;
    renderButton(host: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
    interface Window {
        google?: { accounts?: { id?: GoogleAccountsId } };
    }
}

const loadScript = (): Promise<void> =>
    new Promise((resolve, reject) => {
        // Ya está en la página: el login se puede montar dos veces en una misma
        // sesión de SPA y una segunda etiqueta no dispararía `onload`.
        if (document.querySelector(`script[src="${GSI_SRC}"]`)) {
            resolve();
            return;
        }

        const script = document.createElement('script');
        script.src = GSI_SRC;
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('No se pudo cargar Google Identity Services.'));
        document.head.appendChild(script);
    });

/**
 * Texto del botón. Google solo acepta estos cuatro y los traduce él mismo al
 * `locale` que se le pase — por eso no hay una cadena en español acá.
 */
export type GoogleButtonText = 'continue_with' | 'signin_with' | 'signup_with' | 'signin';

/**
 * Ancho del botón de Google, medido contra el hueco real.
 *
 * Estaba fijo en 320. El botón lo dibuja Google dentro de un iframe y no se
 * encoge solo: en un teléfono de 360px con padding, 320 no entraba y se salía
 * de la pantalla. `renderButton` sólo acepta entre 200 y 400, así que el valor
 * medido se recorta a ese rango; cuando no hay medida —jsdom, o el nodo todavía
 * sin layout— vuelve al 320 de antes.
 */
const GOOGLE_MIN_WIDTH = 200;
const GOOGLE_MAX_WIDTH = 400;

const buttonWidthFor = (host: HTMLElement): number => {
    const measured = Math.round(host.clientWidth);

    if (measured <= 0) {
        return 320;
    }

    return Math.min(GOOGLE_MAX_WIDTH, Math.max(GOOGLE_MIN_WIDTH, measured));
};

export function useGoogleSignIn(
    onCredential: (credential: string) => void,
    buttonText: GoogleButtonText = 'continue_with',
) {
    const status = ref<GoogleSignInStatus>('loading');

    /**
     * Se llama desde `onMounted` de la vista y no desde acá adentro: el `host`
     * es un `ref` de plantilla y no existe hasta que el componente se montó.
     */
    const start = async (host: HTMLElement): Promise<void> => {
        // Se lee acá y no en el módulo para que el valor sea el del build actual
        // y para que el test pueda cambiarlo.
        const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();

        if (clientId === '') {
            status.value = 'unconfigured';
            return;
        }

        try {
            await loadScript();
        } catch {
            status.value = 'unavailable';
            return;
        }

        const accounts = window.google?.accounts?.id;

        if (!accounts) {
            status.value = 'unavailable';
            return;
        }

        accounts.initialize({
            client_id: clientId,
            callback: (response) => {
                // Sin credencial no hay nada que mandarle al backend. Google manda
                // esta forma cuando el usuario cierra el diálogo a mitad de camino.
                if (response.credential) {
                    onCredential(response.credential);
                }
            },
            cancel_on_tap_outside: true,
        });

        accounts.renderButton(host, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: buttonText,
            shape: 'pill',
            logo_alignment: 'center',
            locale: 'es',
            width: buttonWidthFor(host),
        });

        status.value = 'ready';
    };

    return { status, start };
}
