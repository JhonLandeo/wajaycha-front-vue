import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor } from '@testing-library/vue';
import RegisterView from '@/views/auth/RegisterView.vue';
import AuthRepository from '@/repositories/AuthRepository';

/**
 * El registro también entra con Google.
 *
 * Faltaba, y lo noté porque el dueño dijo "no veo el registro ni el login por
 * Google". Con Google no existe un registro aparte —el backend crea la cuenta en
 * el primer ingreso—, pero quien está parado en esta pantalla no tiene por qué
 * saber eso: si el botón no está acá, para esa persona no existe.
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

const mountRegister = () =>
    render(RegisterView, { global: { stubs: { 'v-icon': true, 'router-link': true } } });

const settleScript = async () => {
    await waitFor(() => {
        expect(document.querySelector(`script[src="${GSI_SRC}"]`)).not.toBeNull();
    });
    document.querySelector(`script[src="${GSI_SRC}"]`)?.dispatchEvent(new Event('load'));
};

describe('RegisterView', () => {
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

    it('ofrece el boton de Google rotulado como registro', async () => {
        mountRegister();
        await settleScript();

        // `signup_with` y no `continue_with`: Google traduce el rótulo solo, y en
        // esta pantalla la promesa es crear la cuenta, no "continuar".
        await waitFor(() => {
            expect(renderButton).toHaveBeenCalledWith(
                expect.any(HTMLElement),
                expect.objectContaining({ text: 'signup_with' })
            );
        });
    });

    it('crea la cuenta con la credencial y entra al dashboard', async () => {
        const login = vi.spyOn(AuthRepository, 'loginWithGoogle').mockResolvedValue(true);

        mountRegister();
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
            response: { data: { message: 'Ese email ya está vinculado a otra cuenta de Google.' } }
        });

        mountRegister();
        await settleScript();
        await waitFor(() => expect(initialize).toHaveBeenCalled());

        await initialize.mock.calls[0][0].callback({ credential: 'x' });

        await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith(
                'Ese email ya está vinculado a otra cuenta de Google.'
            );
        });
        expect(push).not.toHaveBeenCalled();
    });

    it('sigue permitiendo registrarse con email y contraseña', () => {
        const { container } = mountRegister();

        expect(container.querySelector('input[type="email"]')).not.toBeNull();
        expect(container.querySelector('#password')).not.toBeNull();
    });
});
