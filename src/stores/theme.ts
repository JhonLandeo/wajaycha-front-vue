import { defineStore } from "pinia";
import { computed, ref, watch } from "vue";

export type ThemePreference = 'light' | 'dark' | 'system';

/**
 * La MISMA clave que lee el script en línea de `index.html`. Si cambia acá,
 * cambia allá: ese script corre antes que Vue para que la página no arranque
 * clara y salte a oscura cuando la aplicación monta.
 *
 * No usa `pinia-plugin-persistedstate` a propósito, aunque el resto del
 * proyecto sí. El plugin guarda un JSON con la forma del store; el script en
 * línea tendría que parsearlo y quedaría atado a esa forma. Una cadena suelta
 * es la única manera de que dos lectores tan distintos no se pisen.
 */
export const THEME_STORAGE_KEY = 'wajaycha-theme';

const isPreference = (value: unknown): value is ThemePreference =>
    value === 'light' || value === 'dark' || value === 'system';

/**
 * `try` alrededor de `localStorage` y no un `if`: Safari en navegación privada
 * y los navegadores con las cookies de terceros bloqueadas tiran una excepción
 * al TOCAR el objeto, no al leerlo vacío. Un tema no vale romper el arranque.
 */
const readStoredPreference = (): ThemePreference => {
    try {
        const raw = localStorage.getItem(THEME_STORAGE_KEY);
        return isPreference(raw) ? raw : 'system';
    } catch {
        return 'system';
    }
};

const writeStoredPreference = (preference: ThemePreference): void => {
    try {
        localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
        // Se pierde entre recargas y la aplicación sigue andando. Ver arriba.
    }
};

/**
 * jsdom no trae `matchMedia`, así que esto no puede darse por sentado.
 *
 * No hay guarda de `typeof window`: esta aplicación no tiene SSR —ni
 * `createSSRApp` ni `renderToString`—, así que `window` siempre existe. Una
 * guarda que nunca puede ser falsa no protege de nada y miente sobre dónde
 * corre este código.
 */
const darkMediaQuery = (): MediaQueryList | null =>
    typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

export const useThemeStore = defineStore('theme', () => {
    /** Lo que la persona ELIGIÓ. `system` es una elección, no la ausencia de una. */
    const preference = ref<ThemePreference>(readStoredPreference());

    /** Lo que dice el sistema operativo ahora mismo. */
    const systemIsDark = ref<boolean>(darkMediaQuery()?.matches ?? false);

    /** Lo que se ve. Es lo único que la interfaz debería mirar. */
    const isDark = computed<boolean>(() =>
        preference.value === 'system' ? systemIsDark.value : preference.value === 'dark'
    );

    const setPreference = (next: ThemePreference): void => {
        preference.value = next;
        writeStoredPreference(next);
    };

    // El sistema operativo puede cambiar con la aplicación abierta —un horario
    // automático de noche, por ejemplo—. Sin este listener, quien eligió
    // `system` se queda con el tema que había al cargar la página.
    darkMediaQuery()?.addEventListener('change', (event) => {
        systemIsDark.value = event.matches;
    });

    /**
     * La clase `dark` en `<html>` es lo que enciende las variantes `dark:` de
     * Tailwind (`darkMode: 'class'`) y lo que los cinco gráficos de ECharts ya
     * observaban con un `MutationObserver` desde antes de que existiera este
     * store.
     *
     * `color-scheme` va con ella: es lo que pone en oscuro las barras de scroll,
     * los controles nativos y el fondo por defecto del navegador. Sin eso, un
     * `<select>` o un scrollbar quedan blancos sobre una pantalla negra.
     */
    watch(isDark, (dark) => {
        document.documentElement.classList.toggle('dark', dark);
        document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    }, { immediate: true });

    return { preference, isDark, setPreference };
});
