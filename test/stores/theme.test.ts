import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import { useThemeStore, THEME_STORAGE_KEY } from '@/stores/theme';

/**
 * El store del tema, que es el unico dueno de la clase `dark` en `<html>`.
 *
 * Lo que se afirma acá no es cosmetico: antes de que este store existiera,
 * `tailwind.config.js` no declaraba `darkMode`, asi que las ~200 clases `dark:`
 * del proyecto respondian al sistema operativo mientras cinco graficos de
 * ECharts esperaban una clase que nadie ponia. Media pantalla en cada modo.
 */

/** jsdom no trae `matchMedia`. Hay que fabricarlo, y el store depende de eso. */
const installMatchMedia = (matches: boolean) => {
    const listeners: Array<(e: MediaQueryListEvent) => void> = [];
    const mql = {
        matches,
        media: '(prefers-color-scheme: dark)',
        addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => { listeners.push(cb); },
        removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue(mql));
    /** Simula que el sistema operativo cambio con la aplicacion abierta. */
    return (next: boolean) => {
        mql.matches = next;
        listeners.forEach((cb) => cb({ matches: next } as MediaQueryListEvent));
    };
};

const htmlIsDark = () => document.documentElement.classList.contains('dark');

describe('theme store', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.classList.remove('dark');
        document.documentElement.style.colorScheme = '';
        setActivePinia(createPinia());
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('arranca en "system" cuando nadie eligio nada', () => {
        installMatchMedia(false);

        expect(useThemeStore().preference).toBe('system');
    });

    it('sigue al sistema operativo mientras la preferencia sea "system"', () => {
        installMatchMedia(true);

        const store = useThemeStore();

        expect(store.isDark).toBe(true);
        expect(htmlIsDark()).toBe(true);
    });

    it('una eleccion explicita le gana al sistema operativo', async () => {
        installMatchMedia(true);
        const store = useThemeStore();

        store.setPreference('light');
        await nextTick();

        // El sistema dice oscuro y la persona dijo claro. Gana la persona: es la
        // razon entera por la que la estrategia es 'class' y no 'media'.
        expect(store.isDark).toBe(false);
        expect(htmlIsDark()).toBe(false);
    });

    it('reacciona si el sistema cambia con la aplicacion abierta', async () => {
        const emitSystemChange = installMatchMedia(false);
        const store = useThemeStore();
        expect(store.isDark).toBe(false);

        emitSystemChange(true);
        await nextTick();

        expect(store.isDark).toBe(true);
        expect(htmlIsDark()).toBe(true);
    });

    it('deja de escuchar al sistema cuando la eleccion es explicita', async () => {
        const emitSystemChange = installMatchMedia(false);
        const store = useThemeStore();
        store.setPreference('dark');
        await nextTick();

        emitSystemChange(false);
        await nextTick();

        expect(store.isDark).toBe(true);
    });

    it('guarda la eleccion con la MISMA clave que lee el script de index.html', () => {
        installMatchMedia(false);

        useThemeStore().setPreference('dark');

        // Una cadena suelta y no un JSON: el script en linea de `index.html`
        // corre antes que Vue y no puede depender de la forma del store.
        expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
        expect(THEME_STORAGE_KEY).toBe('wajaycha-theme');
    });

    it('recupera la eleccion guardada al arrancar', () => {
        installMatchMedia(false);
        localStorage.setItem(THEME_STORAGE_KEY, 'dark');

        const store = useThemeStore();

        expect(store.preference).toBe('dark');
        expect(htmlIsDark()).toBe(true);
    });

    it('ignora un valor guardado que no sea una de las tres opciones', () => {
        installMatchMedia(false);
        localStorage.setItem(THEME_STORAGE_KEY, 'fucsia');

        expect(useThemeStore().preference).toBe('system');
    });

    it('pone color-scheme junto con la clase', async () => {
        installMatchMedia(false);
        const store = useThemeStore();

        store.setPreference('dark');
        await nextTick();

        // Sin esto las barras de scroll y los controles nativos se quedan
        // blancos sobre una pantalla negra.
        expect(document.documentElement.style.colorScheme).toBe('dark');
    });

    /*
     * Los dos siguientes existen porque `localStorage` no falla devolviendo
     * vacio: Safari en navegacion privada y los navegadores con el
     * almacenamiento bloqueado TIRAN al tocarlo. Sin estos `catch`, el store
     * revienta durante `createPinia` y se cae la aplicacion entera por un tema.
     */
    it('arranca igual si leer localStorage tira', () => {
        installMatchMedia(true);
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new DOMException('The operation is insecure.');
        });

        const store = useThemeStore();

        expect(store.preference).toBe('system');
        expect(store.isDark).toBe(true);
    });

    it('cambia el tema aunque no pueda guardar la eleccion', async () => {
        installMatchMedia(false);
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new DOMException('QuotaExceededError');
        });
        const store = useThemeStore();

        expect(() => store.setPreference('dark')).not.toThrow();
        await nextTick();

        // Se pierde entre recargas, pero la sesion en curso respeta la eleccion.
        expect(store.preference).toBe('dark');
        expect(htmlIsDark()).toBe(true);
    });

    it('no explota si el navegador no tiene matchMedia', () => {
        // `window.matchMedia` no existe en jsdom ni en navegadores viejos.
        vi.stubGlobal('matchMedia', undefined);

        expect(() => useThemeStore()).not.toThrow();
        expect(useThemeStore().isDark).toBe(false);
    });
});
