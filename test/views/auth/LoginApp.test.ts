import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/vue';
import LoginApp from '@/views/auth/LoginApp.vue';
import AuthRepository from '@/repositories/AuthRepository';

/**
 * La pantalla de login, después de sacarle lo que no era cierto.
 *
 * Tenía cuatro botones sociales sin un solo `@click`. Nada fallaba, porque nada
 * los ejercitaba: eran `<button>` con borde de color e ícono. Estos tests
 * afirman las dos mitades del arreglo — que los tres botones muertos no están, y
 * que el que queda llega de verdad hasta el repositorio.
 */

const GSI_SRC = 'https://accounts.google.com/gsi/client';

const push = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));

const { toast } = vi.hoisted(() => ({
    toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const initialize = vi.fn();
const renderButton = vi.fn();

const mountLogin = () =>
    render(LoginApp, { global: { stubs: { 'v-icon': true, 'router-link': true } } });

/** Dispara el `load` que jsdom nunca dispara, porque no descarga nada. */
const settleScript = async () => {
    await waitFor(() => {
        expect(document.querySelector(`script[src="${GSI_SRC}"]`)).not.toBeNull();
    });
    document.querySelector(`script[src="${GSI_SRC}"]`)?.dispatchEvent(new Event('load'));
};

describe('LoginApp', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test.apps.googleusercontent.com');
        document.head.querySelectorAll(`script[src="${GSI_SRC}"]`).forEach((n) => n.remove());
        window.google = { accounts: { id: { initialize, renderButton } } };
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
    });

    it('ya no ofrece las tres puertas que nunca existieron', () => {
        const { container } = mountLogin();

        // Facebook, Twitter y Apple no tenian backend, ni handler, ni plan. Lo
        // unico que hacian era prometer.
        expect(container.innerHTML).not.toContain('bi-facebook');
        expect(container.innerHTML).not.toContain('bi-twitter');
        expect(container.innerHTML).not.toContain('bi-apple');
    });

    it('sigue ofreciendo el ingreso con email y contraseña', () => {
        mountLogin();

        expect(screen.getByLabelText('Email')).toBeTruthy();
        expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    });

    it('le pide a Google que dibuje su boton al montarse', async () => {
        mountLogin();
        await settleScript();

        await waitFor(() => expect(renderButton).toHaveBeenCalled());
        expect(initialize).toHaveBeenCalledWith(
            expect.objectContaining({ client_id: 'test.apps.googleusercontent.com' })
        );
    });

    it('cambia la credencial de Google por una sesion y entra al dashboard', async () => {
        const login = vi
            .spyOn(AuthRepository, 'loginWithGoogle')
            .mockResolvedValue(true);

        mountLogin();
        await settleScript();
        await waitFor(() => expect(initialize).toHaveBeenCalled());

        await initialize.mock.calls[0][0].callback({ credential: 'id-token-de-google' });

        await waitFor(() => {
            expect(login).toHaveBeenCalledWith('id-token-de-google');
            expect(push).toHaveBeenCalledWith('/dashboard');
        });
    });

    it('avisa y no navega cuando el backend rechaza la credencial', async () => {
        vi.spyOn(AuthRepository, 'loginWithGoogle').mockRejectedValue({
            response: { data: { message: 'No pudimos validar tu cuenta de Google. Probá de nuevo.' } }
        });

        mountLogin();
        await settleScript();
        await waitFor(() => expect(initialize).toHaveBeenCalled());

        await initialize.mock.calls[0][0].callback({ credential: 'forjado' });

        await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith(
                'No pudimos validar tu cuenta de Google. Probá de nuevo.'
            );
        });
        expect(push).not.toHaveBeenCalled();
    });

    it('esconde el bloque entero si el build no trae client id', async () => {
        // Ni separador ni hueco: si no hay Google configurado, la pantalla no
        // insinua que exista.
        vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');

        const { container } = mountLogin();

        // Por el separador y no por el texto "O": cualquier copy futuro con una
        // O mayuscula haria pasar este test sin que signifique nada.
        await waitFor(() => {
            expect(container.querySelector('.with-line')).toBeNull();
        });
        expect(document.querySelector(`script[src="${GSI_SRC}"]`)).toBeNull();
    });

    it('deja el separador y el hueco de Google cuando si hay client id', async () => {
        // El complemento del test anterior. Sin este, esconder el bloque SIEMPRE
        // tambien pasaria — y la funcionalidad estaria rota.
        const { container } = mountLogin();
        await settleScript();

        await waitFor(() => expect(container.querySelector('.with-line')).not.toBeNull());
    });
});
