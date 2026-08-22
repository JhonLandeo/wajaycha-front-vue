import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { createPinia, setActivePinia } from 'pinia';
import ThemeToggle from '@/components/ThemeToggle.vue';
import { useThemeStore } from '@/stores/theme';

/**
 * El selector de tema. Son radios nativos escondidos con `sr-only` y no tres
 * `<button role="radio">`: los radios traen puestas las flechas del teclado y
 * el tabindex movil, que a mano hay que escribir y mantener.
 */

const installMatchMedia = (matches: boolean) => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
        matches,
        media: '(prefers-color-scheme: dark)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    }));
};

const mount = () => render(ThemeToggle, { global: { stubs: { 'v-icon': true } } });

describe('ThemeToggle', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.classList.remove('dark');
        setActivePinia(createPinia());
        installMatchMedia(false);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('ofrece las tres opciones con un nombre accesible cada una', () => {
        mount();

        // Por rol y por nombre, no por clase: es lo que oye quien no ve el icono.
        expect(screen.getByRole('radio', { name: 'Tema claro' })).toBeTruthy();
        expect(screen.getByRole('radio', { name: 'Tema oscuro' })).toBeTruthy();
        expect(screen.getByRole('radio', { name: 'Seguir al sistema' })).toBeTruthy();
    });

    it('marca la opcion vigente y solo esa', () => {
        mount();

        expect(screen.getByRole('radio', { name: 'Seguir al sistema' })).toBeChecked();
        expect(screen.getByRole('radio', { name: 'Tema oscuro' })).not.toBeChecked();
    });

    it('elegir oscuro llega hasta el store y hasta el <html>', async () => {
        mount();

        await userEvent.click(screen.getByRole('radio', { name: 'Tema oscuro' }));

        expect(useThemeStore().preference).toBe('dark');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    it('volver a "Seguir al sistema" devuelve el mando al sistema operativo', async () => {
        installMatchMedia(true);
        mount();
        await userEvent.click(screen.getByRole('radio', { name: 'Tema claro' }));
        expect(document.documentElement.classList.contains('dark')).toBe(false);

        await userEvent.click(screen.getByRole('radio', { name: 'Seguir al sistema' }));

        // El sistema dice oscuro, asi que al soltar la eleccion vuelve al oscuro.
        expect(useThemeStore().preference).toBe('system');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
    });
});
